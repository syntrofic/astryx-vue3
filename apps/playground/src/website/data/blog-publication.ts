// Adapted from Astryx v0.7.17 RSS, plaintext, sitemap, robots and llms.txt routes,
// © Meta Platforms, Inc. and affiliates (MIT).
//
// Publishes the docsite's machine-consumed surfaces both in dev (middleware)
// and in the production build (emitted static assets):
//
//   /llms.txt             byte-identical to upstream (no migration addendum)
//   /rss.xml              RSS 2.0, upstream item structure, all 17 canary-visible
//                         posts including the draft, atom:link alternates to .txt
//   /blog/<slug>.txt      byte-identical plaintext posts (header + raw body,
//                         `tsx live` fences downgraded to plain tsx fences)
//   /sitemap.xml          byte-identical to upstream (510 URLs, priorities and
//                         ordering replicate upstream sitemap.ts)
//   /robots.txt           byte-identical to upstream
//   /sitemap-pages.json   small {path, title} projection consumed by the 404
//                         page's DidYouMean (kept out of the JS bundle)
//
// CANONICAL URL FORM — these surfaces are machine-consumed (agents, crawlers,
// RSS readers), so every URL inside them is the canonical upstream-style path
// on the upstream host: `https://astryx.atmeta.com/blog/<slug>`, never the
// hash-routed `#/blog/<slug>` form. The hash adaptation of this SPA applies
// only to interactive pages. This replaces the earlier deployment-aware hash
// form: PLAYGROUND_BLOG_URL may still override the RSS host for a deployment,
// but paths stay canonical even then.
import type {Plugin} from 'vite';
import source from './blog.generated.json';
import {LLMS_GUIDANCE} from './llms';
import {SITE_URL, getSitemapPages, serializeSitemapXml, sitemapPageIndex} from './sitemap';

const OFFICIAL_SITE = `${SITE_URL}/`;

/**
 * Port of upstream `toStaticLiveBlocks` (lib/blog/liveBlocks.mjs, spec:AST-033
 * FR22): a `tsx live` fence cannot run in plaintext, so its opening line is
 * rewritten to an ordinary `tsx` fence. Upstream finds the opener lines with
 * the Markdown parser — exact even inside blockquotes and lists, and never
 * rewrites a fence quoted inside another code block. This line-level port
 * applies the same rewrite rule to any matching line; it is byte-identical on
 * the pinned corpus (verified against all 17 upstream posts, which contain no
 * live blocks — upstream's fixture post exercises the rule only in tests).
 */
function toStaticLiveBlocks(body: string): string {
  return body
    .split('\n')
    .map(line => line.replace(/(`{3,}|~{3,})[ \t]*tsx[ \t]+live[ \t]*$/, '$1tsx'))
    .join('\n');
}

/**
 * Byte-exact port of the upstream plaintext route (blog/txt/[slug]/route.ts):
 * the header array joins to end at `---\n` and the body follows directly —
 * no blank line after the separator — with a single trailing newline.
 */
function plaintextPost(post: (typeof source.posts)[number]): string {
  const header = [
    `# ${post.title}`,
    '',
    post.description,
    '',
    `Published: ${post.date}`,
    `Authors: ${post.authors.join(', ')}`,
    `Tags: ${post.tags.join(', ')}`,
    '',
    '---',
    '',
  ].join('\n');
  return header + toStaticLiveBlocks(post.body) + '\n';
}

const plainText = new Map<string, string>(source.posts.map(post => [
  `blog/${post.slug}.txt`,
  plaintextPost(post),
] as const));
plainText.set('llms.txt', LLMS_GUIDANCE);

// Byte-exact port of upstream robots.ts as served by Next.js: LF endings,
// blank line before the Sitemap reference, trailing newline.
const ROBOTS_TXT = `User-Agent: *
Allow: /
Disallow: /playground/preview
Disallow: /shadcn/

Sitemap: ${SITE_URL}/sitemap.xml
`;

const XML_ENTITIES: Readonly<Record<string, string>> = {
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
};
const xml = (value: string): string => value.replace(/[&<>"']/g, character => XML_ENTITIES[character] ?? character);

function publicURL(value: string | undefined): URL | undefined {
  if (!value || !/^https?:\/\//i.test(value)) return undefined;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return undefined;
  }
  url.pathname = url.pathname.replace(/\/?$/, '/');
  url.search = '';
  url.hash = '';
  return url;
}

/**
 * Byte-faithful port of the upstream feed (rss.xml/route.ts). Two intentional
 * runtime differences from upstream, both time-like and structural-diff-stable:
 * `lastBuildDate` is our generation time (upstream: its own build time), and
 * the host follows PLAYGROUND_BLOG_URL when an operator sets it. Everything
 * else — element order, indentation, escaping, item order, RFC822 dates at
 * UTC midnight, atom alternates — replicates the upstream serializer.
 */
function feed(site: URL): string {
  const abs = (path: string): string => xml(new URL(path, site).toString());
  const feedUrl = abs('/rss.xml');
  const blogUrl = abs('/blog');
  const lastBuild = new Date().toUTCString();

  const items = source.posts
    .map(post => {
      const link = abs(`/blog/${post.slug}`);
      const txt = abs(`/blog/${post.slug}.txt`);
      const parts = [
        '    <item>',
        `      <title>${xml(post.title)}</title>`,
        `      <link>${link}</link>`,
        `      <guid isPermaLink="true">${link}</guid>`,
        `      <description>${xml(post.description)}</description>`,
        `      <category>${xml(post.type)}</category>`,
        ...post.authors.map(author => `      <author>${xml(author)}</author>`),
      ];
      const date = new Date(`${post.date}T00:00:00Z`);
      if (!Number.isNaN(date.getTime())) {
        parts.push(`      <pubDate>${date.toUTCString()}</pubDate>`);
      }
      // Machine-readable plaintext alternate for this post, as upstream: an
      // atom:link inside the RSS item pointing at the .txt variant.
      parts.push(`      <atom:link rel="alternate" type="text/plain" href="${txt}" />`);
      parts.push('    </item>');
      return parts.join('\n');
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Astryx Blog</title>
    <link>${blogUrl}</link>
    <description>${xml('An open source design system that is fully customizable and agent ready.')}</description>
    <language>en</language>
    <lastBuildDate>${lastBuild}</lastBuildDate>
    <atom:link href="${feedUrl}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}

export function blogPublication(): Plugin {
  let mount = '/';
  let deployment: URL | undefined;
  return {
    name: 'syntrofic-blog-publication',
    config(config) {
      deployment = publicURL(process.env.PLAYGROUND_BLOG_URL) ?? publicURL(config.base);
    },
    configResolved(config) {
      mount = config.base.startsWith('/') ? config.base : '/';
      if (deployment && deployment.pathname === '/' && mount !== '/') {
        deployment.pathname = mount;
      }
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();
        const pathname = req.url?.split('?', 1)[0] ?? '';
        if (!pathname.startsWith(mount)) return next();
        const path = pathname.slice(mount.length);
        if (
          path !== 'rss.xml' &&
          path !== 'llms.txt' &&
          path !== 'robots.txt' &&
          path !== 'sitemap.xml' &&
          path !== 'sitemap-pages.json' &&
          !/^blog\/[a-z0-9-]+\.txt$/.test(path)
        ) {
          return next();
        }
        const body = req.method === 'HEAD' ? undefined : true;
        if (path === 'rss.xml') {
          res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
          res.end(body ? feed(deployment ?? new URL(OFFICIAL_SITE)) : undefined);
        } else if (path === 'robots.txt') {
          // Upstream serves Next.js's exact content types: robots without a
          // charset, sitemap as bare application/xml.
          res.setHeader('Content-Type', 'text/plain');
          res.end(body ? ROBOTS_TXT : undefined);
        } else if (path === 'sitemap.xml') {
          res.setHeader('Content-Type', 'application/xml');
          res.end(body ? serializeSitemapXml(getSitemapPages()) : undefined);
        } else if (path === 'sitemap-pages.json') {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(body ? sitemapPageIndex() : undefined);
        } else {
          const content = plainText.get(path);
          res.statusCode = content == null ? 404 : 200;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end(body ? content ?? 'Not found\n' : undefined);
        }
      });
    },
    generateBundle() {
      for (const [fileName, text] of plainText) {
        this.emitFile({type: 'asset', fileName, source: text});
      }
      this.emitFile({type: 'asset', fileName: 'rss.xml', source: feed(deployment ?? new URL(OFFICIAL_SITE))});
      this.emitFile({type: 'asset', fileName: 'robots.txt', source: ROBOTS_TXT});
      this.emitFile({type: 'asset', fileName: 'sitemap.xml', source: serializeSitemapXml(getSitemapPages())});
      this.emitFile({type: 'asset', fileName: 'sitemap-pages.json', source: sitemapPageIndex()});
    },
  };
}
