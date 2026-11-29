// Snapshot the pinned Astryx page-template registry with upstream source post-processing.
// Astryx source excerpts © Meta Platforms, Inc. and affiliates (MIT).
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  UPSTREAM_REVISION,
  UPSTREAM_ROOT,
  importFile,
  sanitizeForJson,
  writeGeneratedJson,
} from './snapshot-upstream.mjs';

const PAGES_DIR = path.join(
  UPSTREAM_ROOT,
  'packages/cli/assets/templates/pages',
);

const {replaceDemoContent} = await importFile(
  path.join(UPSTREAM_ROOT, 'packages/cli/foundation/discovery/template-adapter.mjs'),
);
const {fillTemplatePlaceholders} = await importFile(
  path.join(UPSTREAM_ROOT, 'packages/cli/foundation/discovery/template-placeholders.mjs'),
);

function extractQuotedField(content, field) {
  const match = new RegExp(`(?:^|\\n) {0,4}${field}:\\s*\\n?\\s*['\"]`).exec(content);
  if (!match) return null;
  const quote = content[match.index + match[0].length - 1];
  let index = match.index + match[0].length;
  let value = '';
  while (index < content.length) {
    const char = content[index];
    if (char === '\\') {
      value += content[index + 1] ?? '';
      index += 2;
      continue;
    }
    if (char === quote) return value;
    value += char;
    index += 1;
  }
  return value;
}

function readDocMeta(docPath, slug) {
  try {
    const content = fs.readFileSync(docPath, 'utf-8');
    return {
      name: extractQuotedField(content, 'name') || slug,
      displayName: extractQuotedField(content, 'displayName') || extractQuotedField(content, 'name') || slug,
      description: extractQuotedField(content, 'description') || '',
      isReady: true,
    };
  } catch {
    return {name: slug, displayName: slug, description: '', isReady: true};
  }
}

async function readTemplateDoc(docPath, slug) {
  try {
    const mod = await importFile(docPath);
    if (mod.doc) return mod.doc;
  } catch {
    // Upstream falls back to the authored scalar metadata when a doc module cannot import.
  }
  return readDocMeta(docPath, slug);
}

const dirs = fs
  .readdirSync(PAGES_DIR, {withFileTypes: true})
  .filter(entry => entry.isDirectory());

const templates = [];
const catalog = [];

for (const dir of dirs) {
  const slug = dir.name;
  const docPath = path.join(PAGES_DIR, slug, 'template.doc.mjs');
  if (!fs.existsSync(docPath)) continue;
  const pagePath = path.join(PAGES_DIR, slug, 'page.tsx');
  if (!fs.existsSync(pagePath)) continue;

  const doc = await readTemplateDoc(docPath, slug);
  let source = '';
  try {
    source = fs.readFileSync(pagePath, 'utf-8');
  } catch {
    /* ignore — upstream emits an empty source in the same case */
  }

  // Displayed source, exactly as upstream's playground/MCP/copy pipeline emits it:
  // demo-content replacement first, then template-icon placeholder filling.
  source = fillTemplatePlaceholders(replaceDemoContent(source).source).source;

  const registry = doc.registry ? sanitizeForJson(doc.registry) : null;
  const scaffold = doc.scaffold === true;
  catalog.push({
    slug,
    name: doc.name || slug,
    displayName: doc.displayName || doc.name || slug,
    description: doc.description || '',
    keywords: Array.isArray(doc.keywords) ? sanitizeForJson(doc.keywords) : [],
    isReady: doc.isReady ?? true,
    category: doc.category || '',
    isHiddenFromOverview: doc.isHiddenFromOverview ?? false,
    scaffold,
    registry,
    source,
  });

  // Upstream's gallery registry deliberately skips scaffolds (blank is a starter,
  // not a showcase). Keep this array byte-equivalent to upstream templateRegistry.
  if (!scaffold) {
    templates.push({
      slug,
      name: doc.name || slug,
      description: doc.description || '',
      isReady: doc.isReady ?? true,
      category: doc.category || '',
      isHiddenFromOverview: doc.isHiddenFromOverview ?? false,
      registry,
      source,
    });
  }
}

templates.sort((a, b) => a.name.localeCompare(b.name));
catalog.sort((a, b) => a.name.localeCompare(b.name) || a.slug.localeCompare(b.slug));
const templateMetadata = templates.map(({source: _source, ...metadata}) => metadata);
const scaffolds = catalog.filter(template => template.scaffold);

await writeGeneratedJson('templateRegistry.generated.json', {
  target: 'canary',
  upstreamRevision: UPSTREAM_REVISION,
  templateCount: templates.length,
  templateMetadataCount: templateMetadata.length,
  templates,
  templateMetadata,
});

await writeGeneratedJson('templateCatalog.generated.json', {
  target: 'canary',
  upstreamRevision: UPSTREAM_REVISION,
  templateCount: catalog.length,
  galleryCount: templates.length,
  scaffoldCount: scaffolds.length,
  templates: catalog,
});

console.log(
  `template registry: ${templates.length} gallery templates + ${scaffolds.length} scaffold (${catalog.length} total)`,
);
console.log(`  scaffold slugs: ${scaffolds.map(template => template.slug).join(', ') || 'none'}`);
