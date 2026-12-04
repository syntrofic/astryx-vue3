#!/usr/bin/env node
// Verify the non-docs content registries against the pinned upstream checkout.
// This script is read-only. It exits non-zero if any canary invariant fails.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  CHANGELOG_REVISION,
  CHANGELOG_ROOT,
  UPSTREAM_REVISION,
  UPSTREAM_ROOT,
  importFile,
  sanitizeForJson,
  upstreamPath,
  withoutIcons,
} from './snapshot-upstream.mjs';

const DATA_DIR = fileURLToPath(new URL('./', import.meta.url));
const PLAYGROUND_PUBLIC_BLOG = path.join(DATA_DIR, '..', '..', '..', 'public', 'website', 'blog');
const UPSTREAM_GENERATED = upstreamPath('apps/docsite/src/generated');
const RELEASES_PER_PAGE = 5;
const RELEASE_SEPARATOR = '\n\n---\n\n';
const RELEASE_HEADING = /^#\s+\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

function readJson(filename) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, filename), 'utf-8'));
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex').slice(0, 16);
}

/** Extract a JSON-serializable object/array literal assigned to a generated const. */
function extractGeneratedJson(relativeFile, constName) {
  const file = path.join(UPSTREAM_GENERATED, relativeFile);
  const text = fs.readFileSync(file, 'utf-8');
  const declaration = new RegExp(`(?:export\\s+)?const\\s+${constName}\\b`).exec(text);
  if (!declaration) throw new Error(`${relativeFile}: missing const ${constName}`);
  const equals = text.indexOf('=', declaration.index + declaration[0].length);
  if (equals < 0) throw new Error(`${relativeFile}: ${constName} has no assignment`);
  let start = -1;
  for (let index = equals + 1; index < text.length; index += 1) {
    if (text[index] === '{' || text[index] === '[') {
      start = index;
      break;
    }
    if (!/\s/.test(text[index]) && text[index] !== '=') break;
  }
  if (start < 0) throw new Error(`${relativeFile}: ${constName} is not a JSON object/array`);

  const closers = {'{': '}', '[': ']'};
  const stack = [];
  let quote = null;
  let escaped = false;
  for (let index = start; index < text.length; index += 1) {
    const char = text[index];
    if (quote) {
      if (escaped) {
        escaped = false;
      } else if (char === '\\') {
        escaped = true;
      } else if (char === quote) {
        quote = null;
      }
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
    } else if (char === '{' || char === '[') {
      stack.push(closers[char]);
    } else if (char === '}' || char === ']') {
      if (stack.pop() !== char) {
        throw new Error(`${relativeFile}: unbalanced literal for ${constName}`);
      }
      if (stack.length === 0) {
        return JSON.parse(text.slice(start, index + 1));
      }
    }
  }
  throw new Error(`${relativeFile}: unterminated literal for ${constName}`);
}

function listFilesRecursive(root) {
  const result = [];
  if (!fs.existsSync(root)) return result;
  for (const entry of fs.readdirSync(root, {withFileTypes: true})) {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) result.push(...listFilesRecursive(full));
    else if (entry.isFile()) result.push(full);
  }
  return result.sort();
}

function stripTypeRefs(rows) {
  return (rows ?? []).map(({typeRefs: _typeRefs, ...row}) => row);
}

function findComponentEntry(registry, packageName, name) {
  const entry = registry.components[packageName]?.find(candidate => candidate.name === name);
  if (!entry) throw new Error(`Missing component entry ${packageName}:${name}`);
  return entry;
}

function stripTitle(markdown) {
  return markdown.replace(/^#\s+.+\n+/, '');
}

/** Independent copy of upstream changelogPages.ts splitReleases(), kept small on purpose. */
function splitReleases(content) {
  const releases = [];
  for (const line of stripTitle(content).split('\n')) {
    if (RELEASE_HEADING.test(line.trimEnd()) || releases.length === 0) releases.push([]);
    releases[releases.length - 1]?.push(line);
  }
  return releases
    .map(lines => lines.join('\n').replace(/\n+---\s*$/, '').trim())
    .filter(release => release !== '');
}

function categoriesOf(release) {
  return [...new Set(Array.from(release.matchAll(/^#### (.+)$/gm), match => match[1]))];
}

function stripHtmlComments(text) {
  return text.replace(/<!--[\s\S]*?-->[ \t]*\n?/g, '');
}

/** Independent copy of upstream PackageStubPage's README body transform. */
function packagePageBody(readme, {stripIntro = false, stripSections = []} = {}) {
  let body = stripHtmlComments(readme.replace(/\r\n?/g, '\n')).replace(/^# .+\n+/, '');
  if (stripIntro) body = body.replace(/^[\s\S]*?(?=\n## |^## )/, '').trimStart();
  for (const section of stripSections) {
    const escaped = section.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    body = body.replace(new RegExp(`## ${escaped}\n[\\s\\S]*?(?=\n## |$)`), '');
  }
  return body.replace(/\n{3,}/g, '\n\n').trim();
}

const results = [];
let failureCount = 0;
async function check(name, assertion) {
  try {
    const detail = await assertion();
    results.push({name, status: 'PASS', detail: detail ?? ''});
    console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`);
  } catch (error) {
    failureCount += 1;
    results.push({name, status: 'FAIL', detail: error?.message ?? String(error)});
    console.error(`FAIL  ${name}`);
    console.error(error?.stack ?? error);
  }
}

console.log(`verify-registries: upstream ${UPSTREAM_ROOT} @ ${UPSTREAM_REVISION}`);
if (!fs.existsSync(upstreamPath('apps/docsite/src/generated/componentRegistry.ts'))) {
  throw new Error(`Pinned upstream checkout is missing generated docsite output: ${UPSTREAM_ROOT}`);
}

// -----------------------------------------------------------------------------
// Components, hooks, type definitions, and authored examples
// -----------------------------------------------------------------------------
await check('component registry payload is byte-identical to upstream generated output', () => {
  const ours = readJson('componentRegistry.generated.json');
  const upstreamComponents = extractGeneratedJson('componentRegistry.ts', 'components');
  assert.deepStrictEqual(ours.components, upstreamComponents);
  assert.equal(JSON.stringify(ours.components), JSON.stringify(upstreamComponents));
  assert.equal(ours.componentCount, 353);
  assert.equal(ours.packageCount, 5);
  assert.equal(Object.values(ours.components).flat().length, 353);
  return `353 entries, sha256 ${sha256(JSON.stringify(ours.components))}`;
});

await check('component entry counts reconcile with upstream .doc.mjs file counts', () => {
  const ours = readJson('componentRegistry.generated.json');
  const expectedFiles = {
    '@astryxdesign/charts': 6,
    '@astryxdesign/core': 272,
    '@astryxdesign/lab': 47,
    '@astryxdesign/richtext': 4,
    '@astryxdesign/vega': 1,
  };
  const expectedEntries = {
    '@astryxdesign/charts': 6,
    '@astryxdesign/core': 278,
    '@astryxdesign/lab': 64,
    '@astryxdesign/richtext': 4,
    '@astryxdesign/vega': 1,
  };
  assert.deepStrictEqual(Object.keys(ours.components), Object.keys(expectedEntries));
  for (const meta of ours.packages) {
    assert.equal(meta.docFileCount, expectedFiles[meta.name], `${meta.name} doc file count`);
    assert.equal(meta.entryCount, expectedEntries[meta.name], `${meta.name} entry count`);
    assert.equal(ours.components[meta.name].length, meta.entryCount);
    assert.equal(meta.componentEntryCount + meta.hookEntryCount, meta.entryCount);
  }
  const detail = ours.packages
    .map(meta => `${meta.name.replace('@astryxdesign/', '')}: ${meta.entryCount} entries/${meta.docFileCount} files`)
    .join(', ');
  return detail;
});

await check('five representative entries match their upstream .doc.mjs sources deeply', async () => {
  const registry = readJson('componentRegistry.generated.json');
  const spots = [
    ['@astryxdesign/core', 'Button', 'packages/core/src/Button/Button.doc.mjs', null],
    ['@astryxdesign/core', 'ContextMenuItem', 'packages/core/src/ContextMenu/ContextMenuItem.doc.mjs', 'ContextMenu'],
    ['@astryxdesign/core', 'ChatComposerTokenElement', 'packages/core/src/Chat/ChatComposerTokenElement.doc.mjs', 'Chat'],
    // Directory-primary hook parenting: usePopover.doc.mjs does not declare
    // subComponentOf, but upstream still attaches it to the Popover family.
    ['@astryxdesign/core', 'usePopover', 'packages/core/src/Popover/usePopover.doc.mjs', 'Popover'],
    ['@astryxdesign/richtext', 'RichTextEditor', 'packages/richtext/src/RichTextEditor.doc.mjs', null],
  ];
  for (const [packageName, name, relativeDoc, expectedParent] of spots) {
    const entry = findComponentEntry(registry, packageName, name);
    const {docs: doc} = await importFile(upstreamPath(relativeDoc));
    assert.equal(entry.name, doc.name, `${name} name`);
    assert.equal(entry.displayName, doc.displayName, `${name} displayName`);
    assert.equal(entry.parentDoc ?? null, expectedParent, `${name} parent`);
    assert.deepStrictEqual(stripTypeRefs(entry.props), sanitizeForJson(doc.props ?? []), `${name} props`);
    assert.deepStrictEqual(entry.params ?? null, doc.params ? sanitizeForJson(doc.params) : null, `${name} params`);
    assert.deepStrictEqual(entry.returns ?? null, doc.returns ? sanitizeForJson(doc.returns) : null, `${name} returns`);
    if (doc.usage) assert.deepStrictEqual(entry.usage, sanitizeForJson(doc.usage), `${name} usage`);
    else if (doc.description) assert.deepStrictEqual(entry.usage, {description: doc.description}, `${name} description usage`);
    if (doc.theming) assert.deepStrictEqual(entry.theming, sanitizeForJson(doc.theming), `${name} theming`);
    assert.ok(entry.typeDefs !== undefined, `${name} typeDefs present`);
  }
  return spots.map(([, name]) => name).join(', ');
});

await check('component type references all resolve to extracted type definitions', () => {
  const registry = readJson('componentRegistry.generated.json');
  let referenceCount = 0;
  for (const [packageName, entries] of Object.entries(registry.components)) {
    for (const entry of entries) {
      const definitions = new Set((entry.typeDefs ?? []).map(definition => definition.name));
      for (const row of [...(entry.props ?? []), ...(entry.params ?? []), ...(entry.returns ?? [])]) {
        for (const typeName of row.typeRefs ?? []) {
          referenceCount += 1;
          assert.ok(definitions.has(typeName), `${packageName}:${entry.name}.${row.name} missing typeDef ${typeName}`);
        }
      }
    }
  }
  return `${referenceCount} prop/param/return type references resolve`;
});

await check('authored component examples preserve upstream order and source', async () => {
  const examples = readJson('componentExamples.generated.json');
  assert.equal(Object.keys(examples.exampleOrder).length, 50);
  assert.deepStrictEqual(examples.setupExamples, {});
  const {docs: buttonDoc} = await importFile(upstreamPath('packages/core/src/Button/Button.doc.mjs'));
  const {docs: chartDoc} = await importFile(upstreamPath('packages/charts/src/Chart.doc.mjs'));
  assert.deepStrictEqual(examples.exampleOrder.Button, buttonDoc.examples.map(example => example.label));
  assert.deepStrictEqual(examples.examples.Button, sanitizeForJson(buttonDoc.examples));
  assert.deepStrictEqual(examples.exampleOrder.Chart, chartDoc.examples.map(example => example.label));
  assert.deepStrictEqual(examples.examples.Chart, sanitizeForJson(chartDoc.examples));
  return `50 ordered example sets; Button=${examples.exampleOrder.Button.length}, Chart=${examples.exampleOrder.Chart.length} spot-checked byte-deep`;
});

// -----------------------------------------------------------------------------
// Templates
// -----------------------------------------------------------------------------
await check('template registry and metadata are byte-identical to upstream generated output', () => {
  const ours = readJson('templateRegistry.generated.json');
  const upstreamTemplates = extractGeneratedJson('templateRegistry.ts', 'templates');
  const upstreamMetadata = extractGeneratedJson('templateMetadataRegistry.ts', 'templateMetadata');
  assert.deepStrictEqual(ours.templates, upstreamTemplates);
  assert.deepStrictEqual(ours.templateMetadata, upstreamMetadata);
  assert.equal(JSON.stringify(ours.templates), JSON.stringify(upstreamTemplates));
  assert.equal(JSON.stringify(ours.templateMetadata), JSON.stringify(upstreamMetadata));
  assert.equal(ours.templates.length, 57);
  assert.equal(ours.templateMetadata.length, 57);
  assert.equal(ours.templates.some(template => template.slug === 'blank'), false, 'scaffold blank must stay out of the gallery registry');
  assert.ok(ours.templates.every(template => typeof template.source === 'string' && template.source.length > 100));
  return `57/57 templates and 57/57 metadata rows, source sha256 ${sha256(JSON.stringify(ours.templates))}`;
});

await check('full template catalog retains exactly one upstream scaffold outside the gallery', async () => {
  const registry = readJson('templateRegistry.generated.json');
  const catalog = readJson('templateCatalog.generated.json');
  assert.equal(catalog.templateCount, 58);
  assert.equal(catalog.galleryCount, 57);
  assert.equal(catalog.scaffoldCount, 1);
  assert.equal(catalog.templates.length, 58);
  const blank = catalog.templates.find(template => template.slug === 'blank');
  assert.ok(blank, 'blank scaffold exists in the full catalog');
  assert.equal(blank.scaffold, true);
  assert.equal(registry.templates.some(template => template.slug === 'blank'), false);

  // Every gallery row is the same post-processed source as the full catalog,
  // with only catalog-only metadata added.
  const catalogBySlug = new Map(catalog.templates.map(template => [template.slug, template]));
  for (const template of registry.templates) {
    const full = catalogBySlug.get(template.slug);
    assert.ok(full, `${template.slug} exists in full catalog`);
    assert.equal(full.source, template.source, `${template.slug} source matches catalog`);
    assert.equal(full.scaffold, false, `${template.slug} is not a scaffold`);
  }

  // Independently apply upstream's two display-source transforms to blank/page.tsx.
  const {replaceDemoContent} = await importFile(upstreamPath('packages/cli/foundation/discovery/template-adapter.mjs'));
  const {fillTemplatePlaceholders} = await importFile(upstreamPath('packages/cli/foundation/discovery/template-placeholders.mjs'));
  const rawBlank = fs.readFileSync(upstreamPath('packages/cli/assets/templates/pages/blank/page.tsx'), 'utf-8');
  const expectedBlank = fillTemplatePlaceholders(replaceDemoContent(rawBlank).source).source;
  assert.equal(blank.source, expectedBlank, 'blank scaffold post-processed source');
  return '58 total = 57 gallery + blank scaffold; blank source transform exact';
});

// -----------------------------------------------------------------------------
// Themes
// -----------------------------------------------------------------------------
await check('theme registry matches all six upstream themes and component overrides', async () => {
  const ours = readJson('themeRegistry.generated.json');
  const upstreamOverrides = extractGeneratedJson('themeRegistry.ts', 'componentOverrides');
  assert.deepStrictEqual(ours.componentOverrides, upstreamOverrides);
  assert.equal(JSON.stringify(ours.componentOverrides), JSON.stringify(upstreamOverrides));
  assert.deepStrictEqual(ours.slugs, ['butter', 'gothic', 'matcha', 'neutral', 'stone', 'y2k']);
  assert.deepStrictEqual(ours.explorerOrder, ['neutral', 'stone', 'gothic', 'matcha', 'y2k', 'butter']);
  assert.equal(ours.themeCount, 6);
  assert.equal(Object.keys(ours.themeObjects).length, 6);

  const expectedTokens = {butter: 200, gothic: 199, matcha: 212, neutral: 197, stone: 198, y2k: 210};
  const expectedOverrideGroups = {butter: 57, gothic: 48, matcha: 5, neutral: 15, stone: 22, y2k: 52};
  for (const slug of ours.slugs) {
    const packageName = `@astryxdesign/theme-${slug}`;
    const built = (await importFile(upstreamPath('packages/themes', slug, 'dist', `${slug}.js`)))[`${slug}Theme`];
    assert.ok(built, `${slug} built theme export`);
    assert.deepStrictEqual(ours.themeObjects[packageName], withoutIcons(built), `${slug} built theme`);
    assert.deepStrictEqual(ours.themeObjectsFull[packageName], {
      ...withoutIcons(built),
      components: upstreamOverrides[packageName],
    }, `${slug} full theme`);
    assert.equal(Object.keys(ours.themeObjects[packageName].tokens ?? {}).length, expectedTokens[slug], `${slug} token count`);
    assert.equal(Object.keys(upstreamOverrides[packageName] ?? {}).length, expectedOverrideGroups[slug], `${slug} override groups`);
    assert.deepStrictEqual(ours.iconRegistry[packageName].names, Object.keys(built.icons ?? {}), `${slug} icon slots`);
    assert.equal(ours.iconRegistry[packageName].count, 29, `${slug} icon count`);
  }
  return '6 themes: tokens butter=200/gothic=199/matcha=212/neutral=197/stone=198/y2k=210; 29 icon slots each';
});

await check('theme CSS registry and Themes page data contain exactly the upstream six in upstream order', () => {
  const ours = readJson('themeRegistry.generated.json');
  const upstreamCss = fs.readFileSync(path.join(UPSTREAM_GENERATED, 'themes.css'), 'utf-8')
    .split('\n')
    .filter(line => line.startsWith('@import '));
  assert.deepStrictEqual(ours.cssImports, upstreamCss);

  const themesTs = fs.readFileSync(path.join(DATA_DIR, 'themes.ts'), 'utf-8');
  assert.equal(themesTs.includes('theme-chocolate'), false, 'chocolate is not one of the six upstream canary themes');
  assert.equal(themesTs.includes('chocolateName'), false);
  const arrayStart = themesTs.indexOf('export const SITE_THEMES');
  const arrayText = themesTs.slice(arrayStart);
  const order = [...arrayText.matchAll(/name: (\w+)Name,/g)].map(match => match[1]);
  assert.deepStrictEqual(order, ['neutral', 'stone', 'gothic', 'matcha', 'y2k', 'butter']);
  return `css imports ${upstreamCss.length}, gallery order ${order.join(' → ')}`;
});

// -----------------------------------------------------------------------------
// Package registry, raw text, and renderable package docs
// -----------------------------------------------------------------------------
await check('package registry and raw package text are byte-identical to upstream', () => {
  const registry = readJson('packageRegistry.generated.json');
  const upstreamPackages = extractGeneratedJson('packageRegistry.ts', 'packages');
  assert.deepStrictEqual(registry.packages, upstreamPackages);
  assert.equal(JSON.stringify(registry.packages), JSON.stringify(upstreamPackages));
  assert.equal(registry.packages.length, 12);

  const packageText = readJson('packageText.generated.json');
  const upstreamText = JSON.parse(fs.readFileSync(path.join(UPSTREAM_GENERATED, 'packageText.json'), 'utf-8'));
  assert.deepStrictEqual(packageText, upstreamText);
  assert.equal(JSON.stringify(packageText), JSON.stringify(upstreamText));
  assert.equal(packageText.length, 12);
  return `12 package records; packageText payload sha256 ${sha256(JSON.stringify(packageText))}`;
});

await check('renderable package docs preserve exact upstream package-page bodies', () => {
  const docs = readJson('packageDocs.generated.json');
  const packageText = readJson('packageText.generated.json');
  assert.deepStrictEqual(docs.map(doc => doc.slug), ['packages/core', 'packages/cli', 'packages/lab', 'packages/charts', 'packages/richtext', 'packages/vega']);
  const expectedSections = {core: 3, cli: 12, lab: 7, charts: 4, richtext: 5, vega: 8};
  for (const doc of docs) {
    const slug = doc.slug.replace('packages/', '');
    const raw = packageText.find(text => text.name === doc.package)?.readme;
    assert.ok(raw, `${doc.package} raw README exists`);
    const expectedBody = packagePageBody(raw, {
      stripIntro: slug === 'core',
      stripSections: slug === 'core' ? ['Quick Start', 'Resources', 'Astryx CLI'] : [],
    });
    assert.equal(doc.body, expectedBody, `${slug} exact rendered markdown body`);
    assert.equal(doc.sections.length, expectedSections[slug], `${slug} section count`);
    const joined = doc.sections.map(section => section.content[0]?.text ?? '').join('\n\n');
    for (const section of doc.sections) {
      assert.ok(expectedBody.includes(section.content[0]?.text ?? ''), `${slug}:${section.title} section text occurs in exact body`);
    }
    assert.ok(joined.length <= expectedBody.length, `${slug} sections do not exceed body`);
  }
  const core = docs.find(doc => doc.slug === 'packages/core');
  assert.deepStrictEqual(core.sections.map(section => section.title), ['Component Docs', 'Page Layouts', 'Related Packages']);
  return 'core strips intro + Quick Start/Resources/Astryx CLI exactly; section counts core=3 cli=12 lab=7 charts=4 richtext=5 vega=8';
});

// -----------------------------------------------------------------------------
// Blog
// -----------------------------------------------------------------------------
await check('blog posts, fixtures, types, tags, dark images, and image sizes are upstream-exact', () => {
  const ours = readJson('blog.generated.json');
  const upstreamPosts = extractGeneratedJson('blogRegistry.ts', 'blogPosts');
  const upstreamTypes = extractGeneratedJson('blogRegistry.ts', 'blogTypes');
  const upstreamTags = extractGeneratedJson('blogRegistry.ts', 'blogTags');
  const upstreamFixtures = extractGeneratedJson('blogRegistry.ts', 'blogFixturePosts');
  const upstreamDarkImages = extractGeneratedJson('blogRegistry.ts', 'blogDarkImages');
  const upstreamImageSizes = extractGeneratedJson('blogRegistry.ts', 'blogImageSizes');
  assert.deepStrictEqual(ours.posts, upstreamPosts);
  assert.deepStrictEqual(ours.types, upstreamTypes);
  assert.deepStrictEqual(ours.tags, upstreamTags);
  assert.deepStrictEqual(ours.fixturePosts, upstreamFixtures);
  assert.deepStrictEqual(ours.darkImages, upstreamDarkImages);
  assert.deepStrictEqual(ours.imageSizes, upstreamImageSizes);
  assert.equal(JSON.stringify(ours.posts), JSON.stringify(upstreamPosts));
  assert.equal(ours.blogPostCount, 17);
  assert.equal(ours.posts.length, 17);
  const draft = ours.posts.find(post => post.slug === 'meet-astryx-from-shadcn');
  assert.equal(draft?.draft, true, 'draft canary post must be present');
  return `17 posts including draft meet-astryx-from-shadcn; 1 fixture; ${upstreamDarkImages.length} dark images; sha256 ${sha256(JSON.stringify(ours.posts))}`;
});

await check('blog public assets are byte-for-byte copies of the upstream public/blog tree', () => {
  const upstreamRoot = upstreamPath('apps/docsite/public/blog');
  const upstreamFiles = listFilesRecursive(upstreamRoot);
  assert.equal(upstreamFiles.length, 81);
  let mismatches = [];
  for (const upstreamFile of upstreamFiles) {
    const relative = path.relative(upstreamRoot, upstreamFile);
    const localFile = path.join(PLAYGROUND_PUBLIC_BLOG, relative);
    if (!fs.existsSync(localFile)) {
      mismatches.push(`${relative}: missing`);
    } else if (!fs.readFileSync(localFile).equals(fs.readFileSync(upstreamFile))) {
      mismatches.push(`${relative}: bytes differ`);
    }
  }
  assert.deepStrictEqual(mismatches, []);
  const localCount = listFilesRecursive(PLAYGROUND_PUBLIC_BLOG).length;
  return `${upstreamFiles.length}/81 upstream files byte-equal under public/website/blog (${localCount - upstreamFiles.length} deliberate legacy extras retained)`;
});

await check('blog example asset source is byte-identical to its upstream fixture', () => {
  const ours = readJson('blog.generated.json');
  const assets = ours.exampleAssets['live-example-sample'];
  assert.deepStrictEqual(Object.keys(assets ?? {}), ['./SampleCard']);
  const upstreamFile = upstreamPath('apps/docsite/src/content/blog/fixtures/live-example-sample/SampleCard.tsx');
  assert.equal(assets['./SampleCard'].path, 'apps/docsite/src/content/blog/fixtures/live-example-sample/SampleCard.tsx');
  assert.equal(assets['./SampleCard'].source, fs.readFileSync(upstreamFile, 'utf-8'));
  return 'live-example-sample ./SampleCard source exact';
});

// -----------------------------------------------------------------------------
// Changelog
// -----------------------------------------------------------------------------
await check('changelog package coverage, stable display order, hrefs, and pagination are official-site-exact', () => {
  const index = readJson('changelog.generated.json');
  // Official production docs (astryx.atmeta.com) omit canary-only charts/lab tabs.
  assert.deepStrictEqual(index.map(entry => entry.slug), ['core', 'cli', 'richtext']);
  assert.deepStrictEqual(index.map(entry => entry.href), ['/changelog', '/changelog/cli', '/changelog/richtext']);
  const expected = {core: [67, 14], cli: [66, 14], richtext: [19, 4]};
  for (const entry of index) {
    assert.equal(entry.name, `@astryxdesign/${entry.slug}`);
    assert.equal(entry.releaseCount, expected[entry.slug][0], `${entry.slug} release count`);
    assert.equal(entry.pageCount, expected[entry.slug][1], `${entry.slug} page count`);
    assert.equal(entry.source, `https://github.com/meta/astryx/blob/${CHANGELOG_REVISION}/packages/${entry.slug}/CHANGELOG.md`);
    assert.equal(entry.releases.length, entry.releaseCount);
    assert.equal(entry.releases[0].version, '0.7.18', `${entry.slug} newest release`);
  }
  assert.equal(index.some(entry => entry.slug === 'charts' || entry.slug === 'lab'), false, 'canary-only changelogs are not listed');
  assert.equal(index.some(entry => entry.slug === 'vega'), false, 'empty vega changelog is not listed');
  assert.equal(index.some(entry => entry.slug.startsWith('theme-')), false, 'theme changelogs are filtered');
  return 'core 67/14, cli 66/14, richtext 19/4 (releases/pages); 0.7.18 first';
});

await check('every changelog page file exactly matches independent official-source release splitting', () => {
  const index = readJson('changelog.generated.json');
  const changelogDir = path.join(DATA_DIR, 'changelog');
  const pageFiles = fs.readdirSync(changelogDir).filter(file => /^[a-z]+-\d+\.json$/.test(file)).sort();
  assert.equal(pageFiles.length, 32);
  const expectedFiles = [];
  for (const entry of index) {
    const raw = fs.readFileSync(path.join(CHANGELOG_ROOT, `${entry.slug}.md`), 'utf-8').replace(/\r\n?/g, '\n');
    const upstreamReleases = splitReleases(raw);
    assert.equal(upstreamReleases.length, entry.releaseCount, `${entry.slug} independent split count`);
    for (let page = 1; page <= entry.pageCount; page += 1) {
      const filename = `${entry.slug}-${page}.json`;
      expectedFiles.push(filename);
      const pageRows = JSON.parse(fs.readFileSync(path.join(changelogDir, filename), 'utf-8'));
      const expectedRows = upstreamReleases.slice((page - 1) * RELEASES_PER_PAGE, page * RELEASES_PER_PAGE);
      assert.equal(pageRows.length, expectedRows.length, `${filename} row count`);
      for (const [indexInPage, expectedBody] of expectedRows.entries()) {
        const row = pageRows[indexInPage];
        const version = /^#\s+(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\s*$/.exec(expectedBody.split('\n', 1)[0])?.[1];
        assert.equal(row.version, version, `${filename}[${indexInPage}] version`);
        assert.equal(row.body, expectedBody, `${filename}[${indexInPage}] exact body`);
        assert.equal(row.page, page, `${filename}[${indexInPage}] page`);
        assert.deepStrictEqual(row.categories, categoriesOf(expectedBody), `${filename}[${indexInPage}] categories`);
      }
      assert.equal(pageRows.map(row => row.body).join(RELEASE_SEPARATOR), expectedRows.join(RELEASE_SEPARATOR), `${filename} exact joined markdown`);
    }
  }
  assert.deepStrictEqual(pageFiles, expectedFiles.sort(), 'no stale or missing page files');
  const cliFirst = JSON.parse(fs.readFileSync(path.join(changelogDir, 'cli-1.json'), 'utf-8'))[0];
  assert.equal(cliFirst.version, '0.7.18');
  assert.match(cliFirst.body, /^# 0\.7\.18\n/);
  return '32 page files, 152 releases, exact bodies/categories; 0.7.18 at the head of each package';
});

// -----------------------------------------------------------------------------
// Final summary
// -----------------------------------------------------------------------------
console.log('\nverify-registries summary');
for (const result of results) {
  console.log(`${result.status === 'PASS' ? '✅' : '❌'} ${result.name}${result.detail ? ` — ${result.detail}` : ''}`);
}
if (failureCount > 0) {
  console.error(`\n${failureCount} verification check(s) failed`);
  process.exit(1);
}
console.log(`\nAll ${results.length} registry verification checks passed.`);
