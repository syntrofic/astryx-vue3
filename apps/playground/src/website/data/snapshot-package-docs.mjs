// Snapshots the pinned upstream package registries used by the Astryx docsite.
// Astryx source excerpts © Meta Platforms, Inc. and affiliates (MIT).
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {
  UPSTREAM_REVISION,
  UPSTREAM_ROOT,
  writeGeneratedJson,
} from './snapshot-upstream.mjs';

const repository = 'https://github.com/meta/astryx';

// Every distributable package the upstream docsite dependency set documents.
// Themes stay in packageText/packageRegistry because upstream emits them there;
// packageDocs (the renderable package pages) is filtered to non-theme packages.
const PACKAGE_DIRS = [
  ['charts', 'packages/charts'],
  ['cli', 'packages/cli'],
  ['core', 'packages/core'],
  ['lab', 'packages/lab'],
  ['richtext', 'packages/richtext'],
  ['theme-butter', 'packages/themes/butter'],
  ['theme-gothic', 'packages/themes/gothic'],
  ['theme-matcha', 'packages/themes/matcha'],
  ['theme-neutral', 'packages/themes/neutral'],
  ['theme-stone', 'packages/themes/stone'],
  ['theme-y2k', 'packages/themes/y2k'],
  ['vega', 'packages/vega'],
];
const DOCUMENTED_PACKAGES = ['core', 'cli', 'lab', 'charts', 'richtext', 'vega'];

async function readIfPresent(path) {
  try {
    return await readFile(path, 'utf-8');
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    throw error;
  }
}

function displayNameFor(manifest) {
  return (
    manifest.displayName ||
    manifest.name
      .replace('@astryxdesign/', '')
      .replace('theme-', 'Theme: ')
      .replace(/^\w/, char => char.toUpperCase())
  );
}


/** Rewrite upstream React install/API notes for the Vue port package names. */
function rewriteForVuePort(text, packageName) {
  let out = text;
  out = out.replaceAll('@astryxdesign/core', '@syntrofic/core');
  out = out.replaceAll('@astryxdesign/cli', '@syntrofic/cli');
  out = out.replaceAll('@astryxdesign/richtext', '@syntrofic/richtext');
  out = out.replaceAll('@astryxdesign/lab', '@syntrofic/lab');
  out = out.replaceAll('@astryxdesign/charts', '@syntrofic/charts');
  out = out.replaceAll('@astryxdesign/vega', '@syntrofic/vega');
  // Keep display titles that still refer to the upstream product name.
  if (packageName === '@astryxdesign/core') {
    out = out.replace(/\bReact components\b/g, 'Vue 3 components');
    out = out.replace(/\breact\b(?=\s+>=)/gi, 'vue');
  }
  return out;
}

function stripHtmlComments(text) {
  return text.replace(/<!--[\s\S]*?-->[ \t]*\n?/g, '');
}

/**
 * Apply the exact body transform of upstream PackageStubPage.tsx before the
 * Vue adapter splits the continuous Markdown into sections for navigation.
 */
function packagePageBody(readme, {stripIntro = false, stripSections = []} = {}) {
  let body = stripHtmlComments(readme.replace(/\r\n?/g, '\n')).replace(/^# .+\n+/, '');
  if (stripIntro) {
    body = body.replace(/^[\s\S]*?(?=\n## |^## )/, '').trimStart();
  }
  for (const section of stripSections) {
    const escaped = section.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    body = body.replace(new RegExp(`## ${escaped}\n[\\s\\S]*?(?=\n## |$)`), '');
  }
  return body.replace(/\n{3,}/g, '\n\n').trim();
}

/** Split renderable package Markdown at every level-2 heading, preserving order. */
function splitReadmeSections(markdown) {
  const result = [];
  let heading = 'Overview';
  let lines = [];
  let fence = null;
  const push = () => {
    const body = lines.join('\n').trim();
    if (body || result.length > 0 || heading !== 'Overview') {
      result.push([heading, body]);
    }
  };

  // The input already had its level-one package title removed. Prose before
  // the first level-two heading remains the Overview section.
  for (const line of markdown.replace(/\r\n?/g, '\n').split('\n')) {
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fenceMatch) {
      if (!fence) {
        fence = fenceMatch[1];
      } else if (fenceMatch[1][0] === fence[0] && fenceMatch[1].length >= fence.length) {
        fence = null;
      }
    }
    const candidate = fence ? null : /^## (.+)$/.exec(line);
    if (candidate) {
      push();
      heading = candidate[1];
      lines = [];
    } else {
      lines.push(line);
    }
  }
  push();
  return result;
}

const packageRecords = [];
for (const [slug, packagePath] of PACKAGE_DIRS) {
  const root = join(UPSTREAM_ROOT, packagePath);
  const [manifestText, readme, changelog] = await Promise.all([
    readFile(join(root, 'package.json'), 'utf-8'),
    readIfPresent(join(root, 'README.md')),
    readIfPresent(join(root, 'CHANGELOG.md')),
  ]);
  const manifest = JSON.parse(manifestText);
  packageRecords.push({
    slug,
    manifest,
    packagePath,
    readme,
    changelog,
  });
}

const packageRegistry = packageRecords
  .map(({manifest, packagePath, readme, changelog}) => ({
    name: manifest.name,
    displayName: displayNameFor(manifest),
    version: manifest.version,
    description: manifest.description || '',
    packagePath,
    canaryOnly: manifest.astryx?.canaryOnly === true,
    peerDependencies: manifest.peerDependencies ?? {},
    hasReadme: readme != null,
    hasChangelog: changelog != null,
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

const packageText = packageRecords
  .map(({manifest, readme, changelog}) => ({
    name: manifest.name,
    readme,
    changelog,
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

const documented = DOCUMENTED_PACKAGES.map(slug => {
  const record = packageRecords.find(candidate => candidate.slug === slug);
  if (!record) throw new Error(`Missing documented package ${slug}`);
  const {manifest, packagePath, readme, changelog} = record;
  if (readme == null) throw new Error(`Missing README for ${manifest.name}`);
  const isCore = manifest.name === '@astryxdesign/core';
  const body = rewriteForVuePort(packagePageBody(readme, {
    stripIntro: isCore,
    stripSections: isCore ? ['Quick Start', 'Resources', 'Astryx CLI'] : [],
  }), manifest.name);
  const sections = splitReadmeSections(body).map(([heading, sectionBody]) => {
    const id = heading
      .toLowerCase()
      .replace(/['`]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'overview';
    return {
      id,
      title: heading.replaceAll('`', ''),
      content: [{type: 'prose', text: sectionBody}],
    };
  });
  return {
    slug: `packages/${slug}`,
    title: displayNameFor(manifest),
    description: manifest.description || '',
    keywords: [manifest.name, 'upstream', 'package reference'],
    upstream: {
      name: manifest.name,
      version: manifest.version,
      source: `${repository}/blob/${UPSTREAM_REVISION}/${packagePath}/README.md`,
    },
    package: manifest.name,
    packagePath,
    canaryOnly: manifest.astryx?.canaryOnly === true,
    hasChangelog: changelog != null,
    readmeBytes: Buffer.byteLength(readme),
    changelogBytes: changelog == null ? 0 : Buffer.byteLength(changelog),
    renderedBytes: Buffer.byteLength(body),
    body,
    sections,
  };
});

await writeGeneratedJson('packageRegistry.generated.json', {
  target: 'canary',
  upstreamRevision: UPSTREAM_REVISION,
  packages: packageRegistry,
});
await writeGeneratedJson('packageText.generated.json', packageText);
await writeGeneratedJson('packageDocs.generated.json', documented);

console.log(`package registry: ${packageRegistry.length} packages`);
console.log(
  `package text: ${packageText.length} raw README/CHANGELOG records; renderable docs: ${documented.map(doc => doc.package).join(', ')}`,
);
for (const doc of documented) {
  console.log(
    `  ${doc.package}: ${doc.sections.length} README sections, ${doc.readmeBytes} README bytes, ${doc.changelogBytes} CHANGELOG bytes`,
  );
}
