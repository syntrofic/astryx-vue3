// Adapted from Astryx v0.7.17 RSS and plaintext routes, © Meta Platforms, Inc. and affiliates (MIT).
import type {Plugin} from 'vite';
import source from './blog.generated.json';
import {LLMS_GUIDANCE} from './llms';

const OFFICIAL_SITE = 'https://astryx.atmeta.com/';
const description = 'An open source design system that is fully customizable and agent ready.';
const plainText = new Map<string, string>(source.posts.map(post => [
  `blog/${post.slug}.txt`,
  [
    `# ${post.title}`, '', post.description, '', `Published: ${post.date}`,
    `Authors: ${post.authors.join(', ')}`, `Tags: ${post.tags.join(', ')}`, '', '---', '',
    post.body.replace(/^(\s*```tsx) live[ \t]*$/gm, '$1'), '',
  ].join('\n'),
] as const));
plainText.set('llms.txt', LLMS_GUIDANCE);
const XML_ENTITIES: Readonly<Record<string, string>> = {
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
};
const xml = (value: string): string => value.replace(/[&<>"']/g, character => XML_ENTITIES[character] ?? character);
const publicationDate = (date: string): string => new Date(`${date}T00:00:00Z`).toUTCString();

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

function feed(site: URL, isLocal: boolean): string {
  const absolute = (path: string): string => xml(new URL(path, site).href);
  const article = (path: string): string => absolute(isLocal ? `#/${path}` : path);
  const items = source.posts.map(post => {
    const link = article(`blog/${post.slug}`);
    return [
      '    <item>',
      `      <title>${xml(post.title)}</title>`,
      `      <link>${link}</link>`,
      `      <guid isPermaLink="true">${link}</guid>`,
      `      <description>${xml(post.description)}</description>`,
      `      <category>${xml(post.type)}</category>`,
      ...post.authors.map(author => `      <author>${xml(author)}</author>`),
      `      <pubDate>${publicationDate(post.date)}</pubDate>`,
      `      <atom:link rel="alternate" type="text/plain" href="${absolute(`blog/${post.slug}.txt`)}" />`,
      '    </item>',
    ].join('\n');
  });
  const latest = source.posts[0]?.date;
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    '    <title>Astryx Blog</title>',
    `    <link>${article('blog')}</link>`,
    `    <description>${xml(description)}</description>`,
    '    <language>en</language>',
    ...(latest ? [`    <lastBuildDate>${publicationDate(latest)}</lastBuildDate>`] : []),
    `    <atom:link href="${absolute('rss.xml')}" rel="self" type="application/rss+xml" />`,
    ...items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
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
        if (path !== 'rss.xml' && path !== 'llms.txt' && !/^blog\/[a-z0-9-]+\.txt$/.test(path)) return next();
        if (path === 'rss.xml') {
          const scheme = server.config.server.https ? 'https' : 'http';
          const origin = req.headers.host ? publicURL(`${scheme}://${req.headers.host}${mount}`) : undefined;
          const target = deployment ?? origin;
          res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
          res.end(req.method === 'HEAD' ? undefined : feed(target ?? new URL(OFFICIAL_SITE), target != null));
        } else {
          const content = plainText.get(path);
          res.statusCode = content == null ? 404 : 200;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end(req.method === 'HEAD' ? undefined : content ?? 'Not found\n');
        }
      });
    },
    generateBundle() {
      for (const [fileName, text] of plainText) this.emitFile({type: 'asset', fileName, source: text});
      this.emitFile({
        type: 'asset', fileName: 'rss.xml',
        source: feed(deployment ?? new URL(OFFICIAL_SITE), deployment != null),
      });
    },
  };
}
