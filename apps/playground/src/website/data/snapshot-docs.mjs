// Snapshot the upstream docsite's canonical documentation pages.
//
// The CLI stores long documentation topics as a tree of short guides. The
// upstream docsite composes those guides back into one canonical page per
// topic. This script mirrors that composition instead of exposing every raw
// guide as a page. Composition logic is adapted from the MIT-licensed upstream
// files apps/docsite/scripts/docs-pages.mjs and generate-data.mjs.
// Portions copyright (c) Meta Platforms, Inc. and affiliates.

import {readdir, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const upstreamRoot = process.env.ASTRYX_UPSTREAM_ROOT
  ? resolve(process.env.ASTRYX_UPSTREAM_ROOT)
  : '/tmp/astryx-src-cb7f398'; // UPSTREAM_ROOT in snapshot-upstream.mjs (cb7f398 = v0.7.19)
const packageRoot = join(upstreamRoot, 'packages/cli');
const docsSource = join(packageRoot, 'assets/docs');

const {docs: readDocs} = await import(
  pathToFileURL(join(packageRoot, 'api/index.mjs')).href
);
const {runWithDocPackageManager} = await import(
  pathToFileURL(join(packageRoot, 'foundation/env/package-manager.mjs')).href
);

// The upstream constants below are deliberately exact. They define which
// topics are pages, which guides fold into those pages, and how the sidebar
// nests the small number of pages that keep a URL of their own.
const GUIDE_PAGE_NAMESPACES = new Set(['cli']);
const GUIDE_NAMESPACE_PAGES = new Map();
const NESTED_NAMESPACE_PAGES = new Map();
const SIDEBAR_PARENTS = new Map([
  ['cli-experimental-icon-sets', 'icons'],
  ['cli-experimental-icon-set-files', 'icons'],
  ['styling', 'styling-overview'],
  ['calendars', 'internationalization'],
]);
const ROOT_PAGE_ALIASES = new Map([
  ['global', ['cli-global', 'cli-install-once']],
  ['authoring', ['cli-integrations', 'cli-integrations-overview']],
]);
const MOVED_GUIDE_SLUGS = new Map([
  [
    'authoring',
    {
      prefix: 'cli-integrations',
      pages: {
        'cli-writing-docs': 'authoring-building-blocks-docs',
        'cli-integrations-docs-add-a-topic':
          'authoring-building-blocks-docs-add-a-topic',
      },
    },
  ],
]);
const MERGED_TOPICS = new Map([
  ['theme', ['use-a-theme', 'author-a-theme']],
]);
const DATA_ONLY_TOPICS = new Map([['token-tables', 'tokens']]);
const GLOBAL_PAGE = 'global';
const DOCSITE_CLI_STEM = 'npx @syntrofic/cli';
const GLOBAL_PAGE_CLI_STEM = 'astryx';

async function importDoc(file) {
  return import(pathToFileURL(file).href);
}

async function readTreeRecords() {
  const treeDir = join(docsSource, 'tree');
  const records = new Map();
  for (const filename of (await readdir(treeDir)).sort()) {
    if (!filename.endsWith('.doc.mjs')) continue;
    const mod = await importDoc(join(treeDir, filename));
    if (mod.docs?.name) records.set(mod.docs.name, mod.docs);
  }
  return records;
}

const treeRecords = await readTreeRecords();

function treeKeywordsForName(name) {
  return treeRecords.get(name)?.keywords ?? [];
}

function treeKeywordsForRoute(route) {
  const name = route.slice(route.lastIndexOf('/') + 1);
  return treeKeywordsForName(name);
}

function movedGuideRedirects(root, redirects) {
  const moved = MOVED_GUIDE_SLUGS.get(root);
  if (!moved) return {};
  const out = {};
  for (const [slug, href] of Object.entries(redirects)) {
    if (slug.startsWith(`${root}-`)) {
      out[`${moved.prefix}-${slug.slice(root.length + 1)}`] = href;
    }
  }
  for (const [old, now] of Object.entries(moved.pages)) {
    if (Object.hasOwn(redirects, now)) out[old] = redirects[now];
  }
  return out;
}

// Anchor ids exactly as upstream ReferenceDocView's outline builds them: the
// slug of each title, numbered on repeats, with heading blocks consuming their
// own ids in between.
function sectionAnchors(sections) {
  const seen = new Map();
  const unique = (value, fallback) => {
    const base = value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || fallback;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };
  return sections.map(section => {
    const id = unique(section.title, 'section');
    for (const block of section.content ?? []) {
      if (block?.type === 'heading' && block.text) {
        unique(`${section.title} ${block.text}`, `${id}-heading`);
      }
    }
    return id;
  });
}

const routeSlug = route => route.replaceAll('/', '-');

// The Vue site, like the upstream docsite, renders token tables itself. The
// CLI resolves token references for terminal output; keep only the authored
// reference block in the registry.
function withoutResolvedTokens(sections) {
  return sections.map(section => ({
    ...section,
    content: (section.content ?? []).map(block => {
      if (block?.type !== 'token-ref') return block;
      const {resolved: _resolved, ...authored} = block;
      return authored;
    }),
  }));
}

function namespaceCategory(own, guideCategories) {
  if (own) return own;
  return guideCategories.length > 0 &&
    guideCategories.every(category => category === 'foundations')
    ? 'foundations'
    : 'guide';
}

async function namespacePage(route, options = {}) {
  const {slug = route, title, except = [], aliases = []} = options;
  const excluded = child =>
    except.some(skip => child === skip || child.startsWith(`${skip}/`));
  const read = await readDocs(route, undefined, {depth: 'all', detail: 'full'});
  if (read?.type !== 'docs.node' || read.data.kind !== 'namespace') return null;
  const node = read.data;
  const sections = [];
  const starts = [];
  const guideCategories = [];
  if (node.content?.length > 0) {
    sections.push({title: 'Overview', content: node.content});
  }
  const walk = async slots => {
    for (const slot of slots ?? []) {
      for (const child of slot.children) {
        if (!child.route.startsWith(`${route}/`)) continue;
        if (excluded(child.route)) continue;
        if (child.kind === 'generic') {
          const detail = await readDocs(child.route);
          guideCategories.push(detail?.data?.category ?? null);
          starts.push([routeSlug(child.route), sections.length]);
          sections.push(...withoutResolvedTokens(child.sections ?? []));
        } else if (child.kind === 'namespace') {
          starts.push([routeSlug(child.route), sections.length]);
          if (child.content?.length > 0) {
            sections.push({title: child.title, content: child.content});
          }
          await walk(child.slots);
        }
      }
    }
  };
  await walk(node.slots);
  if (guideCategories.length === 0) return null;

  const anchors = sectionAnchors(sections);
  const href = `/docs/${slug}`;
  const redirects = {};
  for (const [guideSlug, index] of starts) {
    redirects[guideSlug] =
      index < sections.length ? `${href}#${anchors[index]}` : href;
  }
  for (const alias of [routeSlug(route), ...aliases]) {
    if (alias !== slug) redirects[alias] = href;
  }
  return {
    page: {
      topic: slug,
      title: title || node.title || route,
      description: node.summary || '',
      category: namespaceCategory(node.category, guideCategories),
      keywords: treeKeywordsForRoute(route),
      sections,
    },
    redirects,
  };
}

async function rootNamespacePages(root, options = {}) {
  const {
    aliases = [],
    nested: nestedRoutes = NESTED_NAMESPACE_PAGES.get(root) ?? [],
  } = options;
  const rootPage = await namespacePage(root, {
    aliases,
    except: nestedRoutes,
  });
  const nested = [];
  for (const route of nestedRoutes) {
    const page = await namespacePage(route, {slug: routeSlug(route)});
    if (!page) continue;
    if (rootPage) page.page.parent = rootPage.page.topic;
    nested.push(page);
  }
  return {root: rootPage, nested};
}

function applySidebarParents(pages, parents = SIDEBAR_PARENTS) {
  const bySlug = new Map(pages.map(page => [page.topic, page]));
  for (const [child, parent] of parents) {
    const page = bySlug.get(child);
    if (!page || !bySlug.has(parent) || child === parent) {
      throw new Error(
        `docs: sidebar parent "${child}" -> "${parent}" needs two different pages.`,
      );
    }
    page.parent = parent;
  }
  for (const page of pages) {
    if (page.parent && bySlug.get(page.parent)?.parent) {
      throw new Error(
        `docs: "${page.topic}" is under "${page.parent}", which is itself under another page.`,
      );
    }
  }
  return pages;
}

function mergeFlatTopics(topics) {
  const bySlug = new Map(topics.map(topic => [topic.topic, topic]));
  const redirects = {};
  const dropped = new Set();
  for (const [host, parts] of MERGED_TOPICS) {
    const page = bySlug.get(host);
    const present = parts.filter(part => bySlug.has(part));
    if (!page || present.length === 0) continue;
    const sections = [];
    const starts = [];
    for (const part of present) {
      starts.push([part, sections.length]);
      sections.push(...bySlug.get(part).sections);
      dropped.add(part);
    }
    page.sections = sections;
    const anchors = sectionAnchors(sections);
    for (const [part, index] of starts) {
      redirects[part] = `/docs/${host}#${anchors[index]}`;
    }
  }
  for (const [topic, host] of DATA_ONLY_TOPICS) {
    if (!bySlug.has(topic)) continue;
    dropped.add(topic);
    redirects[topic] = `/docs/${host}`;
  }
  return {topics: topics.filter(topic => !dropped.has(topic.topic)), redirects};
}

async function treeRoutes(route) {
  const read = await readDocs(route, undefined, {depth: 'all'});
  const routes = [route];
  const walk = slots => {
    for (const slot of slots ?? []) {
      for (const child of slot.children) {
        routes.push(child.route);
        walk(child.slots);
      }
    }
  };
  if (read.type === 'docs.node') walk(read.data.slots);
  return routes;
}

async function docsTreePages() {
  const pages = [];
  const redirects = {};
  const routes = [];
  const list = await readDocs();
  const pending = [];
  const held = new Set();
  for (const {topic: root} of list.meta?.namespaces ?? []) {
    if (GUIDE_PAGE_NAMESPACES.has(root)) {
      pending.push(root);
      for (const spec of GUIDE_NAMESPACE_PAGES.get(root) ?? []) {
        for (const route of await treeRoutes(spec.route)) held.add(route);
        const full = await namespacePage(spec.route, spec);
        if (!full) continue;
        pages.push(full.page);
        Object.assign(redirects, full.redirects);
      }
      continue;
    }
    routes.push(...await treeRoutes(root));
    const {root: full, nested} = await rootNamespacePages(root, {
      aliases: ROOT_PAGE_ALIASES.get(root) ?? [],
    });
    for (const page of nested) {
      pages.push(page.page);
      Object.assign(redirects, page.redirects);
    }
    if (!full) continue;
    pages.push(full.page);
    Object.assign(
      redirects,
      full.redirects,
      movedGuideRedirects(root, full.redirects),
    );
  }
  while (pending.length > 0) {
    const route = pending.shift();
    routes.push(route);
    const read = await readDocs(route);
    if (read.type !== 'docs.node') continue;
    for (const slot of read.data.slots) {
      for (const child of slot.children) {
        if (child.kind !== 'namespace') routes.push(child.route);
        if (child.kind === 'namespace') {
          pending.push(child.route);
        } else if (
          child.kind === 'generic' &&
          child.route.includes('/') &&
          !held.has(child.route)
        ) {
          const doc = (await readDocs(child.route)).data;
          pages.push({
            topic: routeSlug(child.route),
            title: doc.title || child.title,
            description: doc.description || '',
            category: doc.category || null,
            keywords: doc.keywords ?? treeKeywordsForName(child.name),
            sections: doc.sections || [],
          });
        }
      }
    }
  }
  return {pages, redirects, routes};
}

function withCliCommands(sections, show, stem) {
  const cell = cell =>
    /^astryx(\s|$)/.test(cell ?? '')
      ? `${stem}${cell.slice('astryx'.length)}`
      : show(cell ?? '');
  return sections.map(section => ({
    ...section,
    content: (section.content ?? []).map(block => {
      switch (block?.type) {
        case 'prose':
        case 'heading':
          return {...block, text: show(block.text ?? '')};
        case 'code':
          return {...block, code: show(block.code ?? '', block.lang ?? '')};
        case 'list':
          return {...block, items: (block.items ?? []).map(item => show(item))};
        case 'table':
          return {...block, rows: (block.rows ?? []).map(row => row.map(cell))};
        default:
          return block;
      }
    }),
  }));
}

const SHELL_FENCES = new Set(['', 'bash', 'sh', 'shell', 'zsh', 'console']);
const PROSE_FENCES = new Set(['text', 'txt', 'markdown', 'md']);
const SHELL_COMMAND = /(^\s*(?:\$\s+)?|(?:&&|\|\||;|\|)\s*)astryx(?=\s|$)/g;
const INLINE_COMMAND = /`astryx(?=[\s`])/g;

function prefixLine(line, stem, lang) {
  if (lang == null) return line.replace(INLINE_COMMAND, `\`${stem}`);
  if (SHELL_FENCES.has(lang)) return line.replace(SHELL_COMMAND, `$1${stem}`);
  if (PROSE_FENCES.has(lang)) {
    return line
      .replace(INLINE_COMMAND, `\`${stem}`)
      .replace(SHELL_COMMAND, `$1${stem}`);
  }
  return line;
}

// Docs author commands as bare `astryx ...`. Canonical docsite pages show the
// one-off scoped command (`npx @astryxdesign/cli ...`), except on the global
// mode page whose readers have installed the `astryx` binary already.
function prefixCliCommands(text, stem, lang = null) {
  if (stem === 'astryx') return String(text);
  const blockLang = lang == null ? null : lang.toLowerCase();
  let fence = null;
  return String(text)
    .split('\n')
    .map(line => {
      if (blockLang != null) return prefixLine(line, stem, blockLang);
      const marker = /^\s*(`{3,}|~{3,})\s*([\w-]*)/.exec(line);
      if (marker) {
        if (fence == null) {
          fence = {marker: marker[1], lang: marker[2].toLowerCase()};
        } else if (marker[1].startsWith(fence.marker)) {
          fence = null;
        }
        return line;
      }
      return prefixLine(line, stem, fence?.lang ?? null);
    })
    .join('\n');
}

async function readFlatTopics() {
  const topics = [];
  for (const file of await readdir(docsSource)) {
    const match = file.match(/^([\w-]+)\.doc\.mjs$/);
    if (!match) continue;
    // Translations and dense overlays do not match the expression above, but
    // keep the upstream guard explicit for future file-layout changes.
    if (file.includes('.doc.zh.') || file.includes('.doc.dense.')) continue;

    const topic = match[1];
    const docPath = join(docsSource, file);
    let title = '';
    let description = '';
    let category = '';
    let keywords = [];
    let sections = [];
    try {
      const mod = await importDoc(docPath);
      title = mod.docs?.title || '';
      description = mod.docs?.description || '';
      category = mod.docs?.category || '';
      keywords = mod.docs?.keywords ?? [];
      sections = mod.docs?.sections || [];
    } catch {
      // The upstream generator falls back to sparse metadata here. Every
      // pinned input imports successfully; if one does not, the empty section
      // list below makes the failure visible in verification.
    }
    if (sections.length > 0) {
      const read = await readDocs(topic, undefined, {cwd: packageRoot});
      sections = withoutResolvedTokens(read.data.sections);
    }
    topics.push({
      topic,
      title: title || topic,
      description,
      category: category || null,
      keywords,
      sections,
    });
  }
  return topics;
}

async function generateCanonicalDocs() {
  const docTopics = await readFlatTopics();

  const merged = mergeFlatTopics(docTopics);
  docTopics.splice(0, docTopics.length, ...merged.topics);

  const tree = await docsTreePages();
  for (const page of tree.pages) {
    if (docTopics.some(topic => topic.topic === page.topic)) {
      throw new Error(
        `docs: "${page.topic}" is both a flat topic and a docs-tree page.`,
      );
    }
    docTopics.push(page);
  }
  applySidebarParents(docTopics);
  const docsTreeRoutes = [...new Set(tree.routes)].sort();
  const docRedirects = Object.fromEntries(
    Object.entries({...merged.redirects, ...tree.redirects}).sort(([a], [b]) =>
      a.localeCompare(b),
    ),
  );
  for (const slug of Object.keys(docRedirects)) {
    if (docTopics.some(topic => topic.topic === slug)) {
      throw new Error(`docs: "${slug}" is both a page and a redirect.`);
    }
  }

  docTopics.sort((a, b) => a.topic.localeCompare(b.topic));
  for (const topic of docTopics) {
    const stem = topic.topic === GLOBAL_PAGE ? GLOBAL_PAGE_CLI_STEM : DOCSITE_CLI_STEM;
    topic.sections = withCliCommands(
      topic.sections,
      (text, lang = null) => prefixCliCommands(text, stem, lang),
      stem,
    );
  }

  return {docTopics, docRedirects, docsTreeRoutes};
}

const {docTopics, docRedirects, docsTreeRoutes} = await runWithDocPackageManager(
  'npm',
  generateCanonicalDocs,
);

// Keep the established SiteDocument-compatible fields (`slug`, `route`,
// `keywords`, nullable section `id`) while carrying the upstream canonical
// metadata (`topic`, `category`, `parent`) and the exact upstream outline
// anchor for every section.
const documents = docTopics.map(topic => {
  const anchors = sectionAnchors(topic.sections);
  return {
    slug: topic.topic,
    route: topic.topic,
    topic: topic.topic,
    title: topic.title,
    description: topic.description,
    keywords: topic.keywords ?? [],
    category: topic.category,
    ...(topic.parent == null ? {} : {parent: topic.parent}),
    sections: topic.sections.map((section, index) => ({
      ...section,
      id: section.id ?? null,
      anchor: anchors[index],
    })),
  };
});

await writeFile(
  new URL('./guides.generated.json', import.meta.url),
  `${JSON.stringify(documents, null, 2)}\n`,
);
await writeFile(
  new URL('./docRedirects.generated.json', import.meta.url),
  `${JSON.stringify(docRedirects, null, 2)}\n`,
);
await writeFile(
  new URL('./docsTreeRoutes.generated.json', import.meta.url),
  `${JSON.stringify(docsTreeRoutes, null, 2)}\n`,
);

console.log(
  `docs: wrote ${documents.length} canonical pages, ` +
    `${Object.keys(docRedirects).length} redirects, ` +
    `${docsTreeRoutes.length} tree routes`,
);
