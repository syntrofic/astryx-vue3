// Snapshot the pinned Astryx blog registry and public blog assets.
// Pinned Astryx blog source and assets © Meta Platforms, Inc. and affiliates (MIT).
import {copyFile, mkdir, readFile, readdir} from 'node:fs/promises';
import {dirname, join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  UPSTREAM_REVISION,
  UPSTREAM_ROOT,
  importFile,
  writeGeneratedJson,
} from './snapshot-upstream.mjs';

const POSTS_DIR = join(UPSTREAM_ROOT, 'apps/docsite/src/content/blog/posts');
const FIXTURES_DIR = join(UPSTREAM_ROOT, 'apps/docsite/src/content/blog/fixtures');
const PUBLIC_DIR = join(UPSTREAM_ROOT, 'apps/docsite/public');
const UPSTREAM_BLOG_PUBLIC = join(PUBLIC_DIR, 'blog');
const LOCAL_BLOG_PUBLIC = fileURLToPath(new URL('../../../public/website/blog/', import.meta.url));

const postsModule = await importFile(
  join(UPSTREAM_ROOT, 'apps/docsite/src/lib/blog/posts.mjs'),
);
const {collectBlogImages} = await importFile(
  join(UPSTREAM_ROOT, 'apps/docsite/scripts/lib/blog-images.mjs'),
);
const {
  collectExampleAssets,
  collectTags,
  collectTypes,
  discoverPosts,
} = postsModule;

// Local development and canary upstream builds include drafts. In particular this
// preserves meet-astryx-from-shadcn with draft:true instead of dropping it.
const posts = discoverPosts(POSTS_DIR, {includeDrafts: true});
const fixturePosts = discoverPosts(FIXTURES_DIR, {includeDrafts: true});
for (const fixture of fixturePosts) {
  if (posts.some(post => post.slug === fixture.slug)) {
    throw new Error(`Blog fixture "${fixture.slug}" has the same slug as a post`);
  }
}
const types = collectTypes(posts);
const tags = collectTags(posts);
const {darkImages, imageSizes} = collectBlogImages(PUBLIC_DIR);

async function walkFiles(dir) {
  const entries = await readdir(dir, {withFileTypes: true});
  const files = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...await walkFiles(full));
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}

function posix(pathname) {
  return pathname.split('\\').join('/');
}

// Copy the upstream public/blog tree byte-for-byte into the Vue site's public
// directory, preserving upstream's <slug>/<asset> layout. Legacy root-level
// author/cover files already in the Vue tree are left untouched for its chrome.
await mkdir(LOCAL_BLOG_PUBLIC, {recursive: true});
const upstreamFiles = (await walkFiles(UPSTREAM_BLOG_PUBLIC)).sort();
const assets = {};
for (const file of upstreamFiles) {
  const local = posix(relative(UPSTREAM_BLOG_PUBLIC, file));
  const target = join(LOCAL_BLOG_PUBLIC, local);
  await mkdir(dirname(target), {recursive: true});
  await copyFile(file, target);
  assets[`/blog/${local}`] = local;
}

// Compatibility map for the current Vue renderer: light image URL → local dark file.
// The upstream-faithful list is retained separately as darkImages.
const darkAssets = {};
for (const darkPath of darkImages) {
  const lightPath = darkPath.replace(/\.dark(\.[^./]+)$/, '$1');
  if (assets[lightPath] && assets[darkPath]) {
    darkAssets[lightPath] = assets[darkPath];
  }
}

// Post-local live-example modules. JSON cannot carry upstream's dynamic import
// loaders, so the registry carries each specifier's upstream-relative path and
// exact source text for the Vue playground bridge.
const exampleAssets = {};
for (const {slug, dir} of [
  ...posts.map(post => ({slug: post.slug, dir: POSTS_DIR})),
  ...fixturePosts.map(post => ({slug: post.slug, dir: FIXTURES_DIR})),
]) {
  const modules = collectExampleAssets(dir, slug);
  if (modules.length === 0) continue;
  exampleAssets[slug] = {};
  for (const item of modules) {
    exampleAssets[slug][item.specifier] = {
      path: posix(relative(UPSTREAM_ROOT, item.file)),
      source: await readFile(item.file, 'utf-8'),
    };
  }
}

await writeGeneratedJson('blog.generated.json', {
  target: 'canary',
  upstreamRevision: UPSTREAM_REVISION,
  posts,
  types,
  tags,
  blogPostCount: posts.length,
  fixturePosts,
  assets,
  darkAssets,
  darkImages,
  imageSizes,
  exampleAssets,
});

console.log(`blog registry: ${posts.length} posts (${posts.filter(post => post.draft).length} draft), ${fixturePosts.length} fixtures`);
console.log(`  assets: ${upstreamFiles.length} files copied; dark variants: ${darkImages.length}; posts with example assets: ${Object.keys(exampleAssets).length}`);
console.log(`  draft slugs: ${posts.filter(post => post.draft).map(post => post.slug).join(', ') || 'none'}`);
