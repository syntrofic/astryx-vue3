// Pinned Astryx blog source and assets © Meta Platforms, Inc. and affiliates (MIT).
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const revision = '0b48882df9c0bf8e49c8f7306737b6972c8dcd15';
const raw = `https://raw.githubusercontent.com/meta/astryx/${revision}/`;
const docsite = 'apps/docsite/';
const postsPath = `${docsite}src/content/blog/posts/`;
const publicPath = `${docsite}public`;
const assetDirectory = new URL('../../../public/website/blog/', import.meta.url);
const [localSources, localTree] = process.argv.slice(2);

async function get(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response;
}

const tree = localTree ? JSON.parse(await readFile(localTree, 'utf8'))
  : await (await get(`https://api.github.com/repos/meta/astryx/git/trees/${revision}?recursive=1`)).json();
const files = new Set(tree.tree.filter(node => node.type === 'blob').map(node => node.path));

function scalar(raw) {
  const text = raw.trim();
  if (text.startsWith('"') && text.endsWith('"')) return JSON.parse(text);
  if (text.startsWith("'") && text.endsWith("'")) return text.slice(1, -1);
  return text;
}

function frontmatter(rawMarkdown) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(rawMarkdown);
  if (!match) throw new Error('Missing blog frontmatter');
  const metadata = {};
  const lines = match[1].split(/\r?\n/);
  let field;
  for (const line of lines) {
    const key = /^([\w-]+):\s*(.*)$/.exec(line);
    if (key) {
      field = key[1];
      metadata[field] = !key[2] ? [] : key[2].startsWith('[')
        ? key[2].slice(1, -1).split(',').map(scalar)
        : scalar(key[2]);
    } else {
      const item = /^\s+- (.+)$/.exec(line);
      const href = /^\s+href:\s*(.+)$/.exec(line);
      if (item && Array.isArray(metadata[field])) {
        metadata[field].push(field === 'relatedDocs' ? {title: scalar(item[1].replace(/^title:\s*/, ''))} : scalar(item[1]));
      } else if (href && Array.isArray(metadata[field]) && field === 'relatedDocs') {
        metadata[field].at(-1).href = scalar(href[1]);
      } else if (line.trim() && !line.trim().startsWith('#')) {
        throw new Error(`Unsupported blog frontmatter line: ${line}`);
      }
    }
  }
  return {metadata, body: match[2].trim()};
}

const posts = (await Promise.all([...files]
  .filter(path => path.startsWith(postsPath) && path.endsWith('.md'))
  .map(async path => {
    const sourceText = localSources ? await readFile(join(localSources, path.replaceAll('/', '_')), 'utf8')
      : await (await get(raw + path)).text();
    const {metadata, body} = frontmatter(sourceText);
    if (metadata.draft === 'true') return null;
    const {draft: _draft, ...post} = metadata;
    const slug = path.slice(postsPath.length, -3);
    const words = body.replace(/```[\s\S]*?```/g, ' ').replace(/[#>*_`~\-]/g, ' ').split(/\s+/).filter(Boolean).length;
    return {...post, slug, body, readingTimeMinutes: Math.max(1, Math.round(words / 200))};
  }))).filter(Boolean).sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));

const existing = {
  '/blog/authors/astryx-team.png': 'astryx-team.png',
  '/blog/astryx-is-now-available-in-v0/cover.png': 'v0-cover.png',
  '/blog/astryx-meetup-are-design-systems-still-valuable/cover.jpg': 'meetup-cover.jpg',
  '/blog/building-for-people-and-agents/cover.png': 'people-agents-cover.png',
};
const imagePaths = new Set(posts.flatMap(post => [
  post.coverImage,
  ...Array.from(post.body.matchAll(/!\[[^\]]*\]\((\/[^\s)]+)/g), match => match[1]),
].filter(Boolean)));
const assets = {...existing};
const darkAssets = {};
const downloads = new Map();
function registerAsset(path) {
  if (assets[path]) return true;
  if (!files.has(publicPath + path)) return false;
  const local = path.replace(/^\/blog\//, '').replace(/^\//, '');
  assets[path] = local;
  downloads.set(path, local);
  return true;
}
for (const path of imagePaths) {
  if (!registerAsset(path)) continue;
  const dark = path.replace(/(\.[a-z0-9]+)$/i, '.dark$1');
  if (dark !== path && registerAsset(dark)) darkAssets[path] = assets[dark];
}
await Promise.all([...downloads].map(async ([path, local]) => {
  const target = new URL(local, assetDirectory);
  await mkdir(new URL('./', target), {recursive: true});
  const response = await get(raw + publicPath + path);
  await writeFile(target, Buffer.from(await response.arrayBuffer()));
}));
await writeFile(new URL('blog.generated.json', import.meta.url),
  JSON.stringify({posts, assets, darkAssets}, null, 2) + '\n');
