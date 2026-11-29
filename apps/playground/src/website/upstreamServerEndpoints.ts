// Adapted from Astryx v0.7.17 docsite server endpoints,
// © Meta Platforms, Inc. and affiliates (MIT).
//
// Publishes the upstream docsite's machine-consumed server endpoints in the
// Vite development/preview servers. The production site is static, so only
// the playground preview document can also be emitted as a static file; the
// query/API endpoints are documented adaptations in ARCHITECTURE-NOTES.md.

import {spawn} from 'node:child_process';
import {createReadStream} from 'node:fs';
import {copyFileSync, existsSync, mkdirSync, statSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import type {Connect, Plugin, ViteDevServer} from 'vite';

/** `astryx search`'s default result count, and the panel's count upstream. */
const SEARCH_LIMIT = 20;
/** Longest query the upstream API accepts. */
const MAX_QUERY = 200;
/** The query a warm-up runs: any query loads the CLI's search data. */
const WARMUP_QUERY = 'button';
/** How long one MCP request may run before the endpoint stops it. */
const MCP_REPLY_TIMEOUT_MS = 55_000;
const CLI_BIN = ['clients', 'cli', 'bin', 'astryx.mjs'];

// The pinned upstream docsite is the canary target: every configured
// integration is documented, so FILTERED evaluates false. Keep the inputs and
// the algorithm explicit rather than baking in that outcome.
const DOCUMENTED_PACKAGES = new Set([
  '@astryxdesign/core',
  '@astryxdesign/cli',
  '@astryxdesign/lab',
  '@astryxdesign/charts',
  '@astryxdesign/richtext',
  '@astryxdesign/vega',
]);
const CONFIGURED_INTEGRATIONS = [
  '@astryxdesign/lab',
  '@astryxdesign/charts',
  '@astryxdesign/richtext',
  '@astryxdesign/vega',
];
const FILTERED = CONFIGURED_INTEGRATIONS.some(name => !DOCUMENTED_PACKAGES.has(name));

interface SearchLinkTables {
  pages: string[];
  redirects: Record<string, string>;
  anchors: Record<string, string>;
  components: string[];
  templates: string[];
  blocks: Record<string, string>;
  titles: Record<string, string>;
  categories: Record<string, string>;
}

interface SearchResult {
  domain: string;
  name: string;
  package?: string;
  section?: string;
  kind?: string;
  title?: string;
  [key: string]: unknown;
}

interface RankedSearchResponse {
  type: string;
  data: {
    query: string;
    matchCount: number;
    results: SearchResult[];
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

type RankSearchIndex = (
  query: string,
  index: unknown,
  options?: {limit?: number; type?: string},
) => Promise<RankedSearchResponse>;

interface SearchRuntime {
  rankSearchIndex: RankSearchIndex;
  index: unknown;
  links: SearchLinkTables;
}

interface McpRuntime {
  bin: string;
  cwd: string;
}

function docPage(route: string, tables: SearchLinkTables, pages: Set<string>): string {
  for (let at = route; at; at = at.slice(0, Math.max(0, at.lastIndexOf('/')))) {
    const slug = at.replaceAll('/', '-');
    if (pages.has(slug)) return `/docs/${slug}`;
    if (Object.hasOwn(tables.redirects, slug)) return tables.redirects[slug]!;
  }
  return '/docs';
}

/** Byte-faithful port of upstream src/lib/searchLinks.mjs searchResultHref. */
function searchResultHref(result: SearchResult, tables: SearchLinkTables): string {
  const components = new Set(tables.components);
  const templates = new Set(tables.templates);
  switch (result.domain) {
    case 'component':
    case 'hook':
      return components.has(result.name) ? `/components/${result.name}` : '/components';
    case 'template':
      if (result.kind === 'block') {
        for (const key of [
          result.name,
          `${result.package ?? ''}-${result.name}`.replace(/[^a-zA-Z0-9_-]/g, '-'),
        ]) {
          if (Object.hasOwn(tables.blocks, key)) return tables.blocks[key]!;
        }
        return '/templates';
      }
      return templates.has(result.name) ? `/templates/${result.name}` : '/templates';
    case 'theme':
      return '/themes';
    case 'doc': {
      const pages = new Set(tables.pages);
      if (result.section) {
        const own = `${result.name.replaceAll('/', '-')}#${result.section}`;
        if (Object.hasOwn(tables.anchors, own)) return tables.anchors[own]!;
      }
      const page = docPage(result.name, tables, pages);
      if (!result.section) return page;
      const slug = page.replace(/^\/docs\/?/, '').replace(/#.*$/, '');
      const key = `${slug}#${result.section}`;
      return Object.hasOwn(tables.anchors, key) ? tables.anchors[key]! : page;
    }
    default:
      return '/';
  }
}

/** Byte-faithful port of upstream searchResultTitle. */
function searchResultTitle(result: SearchResult, href: string, tables: SearchLinkTables): string | undefined {
  if (result.domain !== 'doc') return undefined;
  if (Object.hasOwn(tables.titles, href)) return tables.titles[href]!;
  return result.title?.replace(/^Unorganized › /, '');
}

/** Byte-faithful port of upstream searchResultCategory. */
function searchResultCategory(result: SearchResult, href: string, tables: SearchLinkTables): string | undefined {
  if (result.domain !== 'doc') return undefined;
  return tables.categories[href];
}

function commandEnv(): NodeJS.ProcessEnv {
  const home = path.join(os.tmpdir(), 'astryx-docs-mcp-home');
  mkdirSync(home, {recursive: true});
  return {PATH: process.env.PATH ?? '', HOME: home, NODE_ENV: 'production'};
}

/**
 * The pinned upstream CLI. `.reference` is this repository's prepared package
 * installation; the root node_modules fallback keeps the endpoint usable in a
 * layout where the CLI was installed as a normal dependency instead.
 */
function mcpRuntime(repoRoot: string): McpRuntime {
  const outside = path.join(os.tmpdir(), 'astryx-docs-mcp');
  mkdirSync(outside, {recursive: true});
  for (const packageRoot of [
    path.join(repoRoot, '.reference', 'node_modules', '@astryxdesign', 'cli'),
    path.join(repoRoot, 'node_modules', '@astryxdesign', 'cli'),
  ]) {
    const bin = path.join(packageRoot, ...CLI_BIN);
    if (existsSync(bin)) return {bin, cwd: outside};
  }
  throw new Error('astryx MCP runtime is unavailable: install the pinned reference packages');
}

/**
 * Run `astryx mcp --docs-only` once, send it one message, and resolve with the
 * line it replies. Ported from upstream lib/mcpBridge.mjs, including process-
 * group cleanup on timeout; connect does not expose Request.signal, so client
 * cancellation is the one upstream behavior not reproduced here.
 */
function askMcpServer(
  {bin, cwd}: McpRuntime,
  message: unknown,
  timeoutMs = MCP_REPLY_TIMEOUT_MS,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const ownGroup = process.platform !== 'win32';
    const child = spawn(process.execPath, [bin, 'mcp', '--docs-only'], {
      cwd,
      env: commandEnv(),
      stdio: ['pipe', 'pipe', 'ignore'],
      windowsHide: true,
      detached: ownGroup,
    });
    let output = '';
    let settled = false;
    let timer: NodeJS.Timeout | undefined;
    const stopGroup = () => {
      try {
        if (ownGroup && child.pid !== undefined) process.kill(-child.pid, 'SIGKILL');
        else child.kill('SIGKILL');
      } catch {
        // The group has exited already.
      }
    };
    const finish = (error: Error | null, line?: string) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) {
        stopGroup();
        reject(error);
      } else {
        child.stdin.end();
        resolve(line!);
      }
    };
    timer = setTimeout(
      () => finish(new Error(`astryx mcp gave no answer in ${timeoutMs / 1000} s`)),
      timeoutMs,
    );
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', chunk => {
      output += chunk;
      const end = output.indexOf('\n');
      if (end >= 0) finish(null, output.slice(0, end));
    });
    child.on('error', error => finish(error));
    child.on('close', code => finish(new Error(`astryx mcp exited with ${code} before it answered`)));
    child.stdin.on('error', error => finish(error));
    child.stdin.write(`${JSON.stringify(message)}\n`);
  });
}

/** Whether Streamable HTTP takes a message without an answer. */
function needsNoAnswer(message: unknown): boolean {
  if (message === null || typeof message !== 'object' || Array.isArray(message)) return false;
  const {id, method} = message as {id?: unknown; method?: unknown};
  if (typeof method === 'string') return id === undefined || id === null;
  return 'result' in message || 'error' in message;
}

async function readBody(req: Connect.IncomingMessage): Promise<string> {
  let body = '';
  for await (const chunk of req) body += chunk;
  return body;
}

function sendJson(res: import('node:http').ServerResponse, status: number, body: unknown, head = false): void {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  res.statusCode = status;
  res.setHeader('content-type', 'application/json');
  res.end(head ? undefined : text);
}

function methodNotAllowed(res: import('node:http').ServerResponse): void {
  res.statusCode = 405;
  res.setHeader('allow', 'POST');
  res.end();
}

function contentTypeFor(file: string): string {
  switch (path.extname(file).toLowerCase()) {
    case '.js':
    case '.mjs':
      return 'text/javascript; charset=utf-8';
    case '.css':
      return 'text/css; charset=utf-8';
    case '.html':
      return 'text/html; charset=utf-8';
    case '.json':
    case '.map':
      return 'application/json; charset=utf-8';
    case '.svg':
      return 'image/svg+xml';
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.woff':
      return 'font/woff';
    case '.woff2':
      return 'font/woff2';
    default:
      return 'application/octet-stream';
  }
}

interface EndpointContext {
  root: string;
  repoRoot: string;
  outDir: string;
  mount: string;
  searchRuntime: Promise<SearchRuntime> | null;
}

function loadSearchRuntime(context: EndpointContext): Promise<SearchRuntime> {
  if (!context.searchRuntime) {
    const runtime = (async (): Promise<SearchRuntime> => {
      const website = path.join(context.root, 'src', 'website');
      const [ranker, indexText, linksText] = await Promise.all([
        import(pathToFileURL(path.join(website, 'search', 'vendor', 'api', 'search', 'rankSearchIndex.mjs')).href),
        readFile(path.join(website, 'data', 'searchIndex.generated.json'), 'utf8'),
        readFile(path.join(website, 'data', 'searchLinks.generated.json'), 'utf8'),
      ]);
      return {
        rankSearchIndex: ranker.rankSearchIndex as RankSearchIndex,
        index: JSON.parse(indexText),
        links: JSON.parse(linksText) as SearchLinkTables,
      };
    })();
    context.searchRuntime = runtime.catch(error => {
      context.searchRuntime = null;
      throw error;
    });
  }
  return context.searchRuntime;
}

async function handleSearch(
  req: Connect.IncomingMessage,
  res: import('node:http').ServerResponse,
  url: URL,
  context: EndpointContext,
): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('allow', 'GET, HEAD');
    res.end();
    return;
  }
  const head = req.method === 'HEAD';
  const {rankSearchIndex, index, links} = await loadSearchRuntime(context);
  if (url.searchParams.has('warm')) {
    await rankSearchIndex(WARMUP_QUERY, index, {limit: 1});
    res.statusCode = 204;
    res.setHeader('Cache-Control', 'no-store');
    res.end();
    return;
  }
  const query = url.searchParams.get('q')?.trim() ?? '';
  if (query === '' || query.length > MAX_QUERY) {
    sendJson(res, 400, {error: `q must be 1 to ${MAX_QUERY} characters`}, head);
    return;
  }
  const response = await rankSearchIndex(
    query,
    index,
    FILTERED ? {limit: Number.MAX_SAFE_INTEGER} : {},
  );
  const kept = FILTERED
    ? response.data.results.filter(result => result.package == null || DOCUMENTED_PACKAGES.has(result.package))
    : response.data.results;
  const matchCount = FILTERED ? kept.length : response.data.matchCount;
  const results = kept.slice(0, SEARCH_LIMIT).map(result => {
    const href = searchResultHref(result, links);
    const siteTitle = searchResultTitle(result, href, links);
    const siteCategory = searchResultCategory(result, href, links);
    return {
      ...result,
      href,
      ...(siteTitle ? {siteTitle} : {}),
      ...(siteCategory ? {siteCategory} : {}),
    };
  });
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=86400');
  sendJson(res, 200, {...response, data: {...response.data, matchCount, results}}, head);
}

async function handleMcp(
  req: Connect.IncomingMessage,
  res: import('node:http').ServerResponse,
  context: EndpointContext,
): Promise<void> {
  if (req.method === 'GET' || req.method === 'DELETE' || req.method === 'HEAD') {
    methodNotAllowed(res);
    return;
  }
  if (req.method !== 'POST') {
    methodNotAllowed(res);
    return;
  }
  let message: unknown;
  try {
    message = JSON.parse(await readBody(req));
  } catch {
    sendJson(res, 400, {
      jsonrpc: '2.0',
      id: null,
      error: {code: -32700, message: 'Parse error'},
    });
    return;
  }
  if (needsNoAnswer(message)) {
    res.statusCode = 202;
    res.end();
    return;
  }
  try {
    const line = await askMcpServer(mcpRuntime(context.repoRoot), message);
    sendJson(res, 200, line);
  } catch (error) {
    const id = !Array.isArray(message) && message && typeof message === 'object'
      ? ((message as {id?: unknown}).id ?? null)
      : null;
    sendJson(res, 500, {
      jsonrpc: '2.0',
      id,
      error: {
        code: -32603,
        message: `Internal error: ${error instanceof Error ? error.message : String(error)}`,
      },
    });
  }
}

function serveBuiltAsset(
  req: Connect.IncomingMessage,
  res: import('node:http').ServerResponse,
  assetPath: string,
  context: EndpointContext,
): boolean {
  let relative: string;
  try {
    relative = decodeURIComponent(assetPath);
  } catch {
    return false;
  }
  if (relative.includes('\0')) return false;
  const assetsRoot = path.join(context.outDir, 'assets');
  const file = path.resolve(assetsRoot, relative);
  if (file !== assetsRoot && !file.startsWith(`${assetsRoot}${path.sep}`)) return false;
  if (!existsSync(file) || !statSync(file).isFile()) return false;
  const size = statSync(file).size;
  res.statusCode = 200;
  res.setHeader('Content-Type', contentTypeFor(file));
  res.setHeader('Content-Length', String(size));
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  if (req.method === 'HEAD') {
    res.end();
  } else {
    createReadStream(file).pipe(res);
  }
  return true;
}

async function previewHtml(
  context: EndpointContext,
  server?: ViteDevServer,
): Promise<string> {
  const built = path.join(context.outDir, 'playground-preview.html');
  if (existsSync(built)) return readFile(built, 'utf8');
  const source = await readFile(path.join(context.root, 'playground-preview.html'), 'utf8');
  const transformed = server?.transformIndexHtml
    ? await server.transformIndexHtml('/playground/preview', source)
    : source;
  // A checkout that has never built still gets the real live preview document.
  // Inline the same reset/token layers preview.css imports so that first paint
  // is complete before the dev module graph arrives; as in upstream, this also
  // makes the response a substantial standalone document rather than the SPA
  // shell. The dev CSS modules later insert identical rules, so duplication is
  // order-neutral. Production-shaped builds use external hashed CSS instead.
  const [reset, tokens] = await Promise.all([
    readFile(path.join(context.repoRoot, 'packages', 'core', 'src', 'styles', 'reset.css'), 'utf8'),
    readFile(path.join(context.repoRoot, 'packages', 'core', 'src', 'styles', 'tokens.css'), 'utf8'),
  ]);
  const criticalCss = `<style data-syntrofic-preview-critical-css>\n${reset}\n${tokens}\n</style>`;
  return transformed.includes('</head>')
    ? transformed.replace('</head>', `  ${criticalCss}\n  </head>`)
    : `${criticalCss}\n${transformed}`;
}

function middleware(context: EndpointContext, server?: ViteDevServer): Connect.NextHandleFunction {
  return (req, res, next) => {
    const method = req.method ?? 'GET';
    if (method !== 'GET' && method !== 'HEAD' && method !== 'POST' && method !== 'DELETE') return next();
    let url: URL;
    try {
      url = new URL(req.url ?? '/', 'http://syntrofic.local');
    } catch {
      return next();
    }
    if (!url.pathname.startsWith(context.mount)) return next();
    const pathname = url.pathname.slice(context.mount.length);
    const finish = (work: Promise<void>) => {
      work.catch(error => next(error));
    };

    if (pathname === 'api/search') {
      finish(handleSearch(req, res, url, context));
      return;
    }
    if (pathname === 'mcp') {
      finish(handleMcp(req, res, context));
      return;
    }
    if (pathname === 'playground/preview') {
      finish((async () => {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          res.statusCode = 405;
          res.setHeader('allow', 'GET, HEAD');
          res.end();
          return;
        }
        const html = await previewHtml(context, server);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(req.method === 'HEAD' ? undefined : html);
      })());
      return;
    }
    if ((method === 'GET' || method === 'HEAD') && pathname.startsWith('assets/')) {
      if (serveBuiltAsset(req, res, pathname.slice('assets/'.length), context)) return;
    }
    next();
  };
}

/**
 * Upstream server endpoints adapted to the hash-routed static SPA. See
 * src/website/ARCHITECTURE-NOTES.md for the exact contract and static-host
 * limitations of each surface.
 */
export function upstreamServerEndpoints(): Plugin {
  const context: EndpointContext = {
    root: process.cwd(),
    repoRoot: path.resolve(process.cwd(), '../..'),
    outDir: path.resolve(process.cwd(), 'dist'),
    mount: '/',
    searchRuntime: null,
  };
  return {
    name: 'syntrofic-upstream-server-endpoints',
    configResolved(config) {
      context.root = config.root;
      context.repoRoot = path.resolve(config.root, '../..');
      context.outDir = path.resolve(config.root, config.build.outDir || 'dist');
      context.mount = config.base.startsWith('/') ? config.base : '/';
    },
    configureServer(server) {
      server.middlewares.use(middleware(context, server));
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware(context));
    },
    writeBundle() {
      // Static hosts cannot rewrite /playground/preview to the multi-page
      // output at /playground-preview.html. Emit the same bytes as a directory
      // index, the one portable static-file representation of that URL.
      const source = path.join(context.outDir, 'playground-preview.html');
      if (!existsSync(source)) return;
      const target = path.join(context.outDir, 'playground', 'preview', 'index.html');
      mkdirSync(path.dirname(target), {recursive: true});
      copyFileSync(source, target);
    },
  };
}
