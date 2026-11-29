#!/usr/bin/env node
// Extracts the fixed Astryx Theme Editor overview and sheet data without rendering.
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const reference = join(root, '.reference');
const cli = join(reference, 'node_modules/@astryxdesign/cli');
const manifest = JSON.parse(readFileSync(join(cli, 'package.json'), 'utf8'));
if (manifest.version !== '0.7.17') throw new Error(`Expected Astryx CLI 0.7.17, got ${manifest.version}`);
const source = name => import(pathToFileURL(join(cli, 'api/theme-edit', name)).href);
const [{openProject}, {SHOWCASE_GROUPS, showcaseItems}, {SAMPLE_SEARCH_ITEMS}, {OVERVIEW_SECTIONS}, {catalogItems}] = await Promise.all([
  source('_project.mjs'), source('_preview.mjs'), source('_catalog.mjs'), source('_overview.mjs'), source('_parts.mjs'),
]);
const project = await openProject(reference);
if (project.coreVersion !== manifest.version) throw new Error(`Expected Astryx Core ${manifest.version}, got ${project.coreVersion}`);

const full = showcaseItems(project).items;
const open = showcaseItems(project, 'overlays').items;
const pages = ['dashboard', 'contact-form', 'settings'].map(template => ({
  name: `${template} template`, label: '', template,
}));
const groups = SHOWCASE_GROUPS.map(id => ({
  id,
  items: [...full.filter(item => item.group === id)
    .map(({group, ...item}) => item), ...(id === 'pages' ? pages : [])],
}));
// The fixed editor's census catalog is broader than its visual contact sheet:
// `catalogItems` reads every component doc at cap 24 (variants the sheet's
// cap-12 showcase truncates, the AppShell's mobile layout, and families with
// no sheet section such as Chat), and it is exactly what the fixed census
// extraction renders. The visual sheet keeps the nine-section showcase
// contract; the upstream census catalog travels separately in whole.
const censusCatalogItems = catalogItems(project).items;
const output = join(root, 'scripts/theme-editor-preview/sheet.generated.json');
const rows = items => items.map(item => `      ${JSON.stringify(item)}`).join(',\n');
const fields = groups.map(({id, items}) => `    {"id":${JSON.stringify(id)},"items":[\n${rows(items)}\n    ]}`);
writeFileSync(output, `{"version":${JSON.stringify(manifest.version)},"sampleItems":${JSON.stringify(SAMPLE_SEARCH_ITEMS)},"censusItems":[\n${rows(censusCatalogItems)}\n],\n` +
  `"groups":[\n${fields.join(',\n')}\n],\n` +
  `"overlaySection":[\n${rows(open.map(({group, ...item}) => item))}\n]}\n`);
console.log(`${groups.map(({id, items}) => `${id} ${items.length}`).join(', ')}, census catalog ${censusCatalogItems.length}`);
const overview = OVERVIEW_SECTIONS.map(({title, tree}) => ({name: title, label: '', tree}));
writeFileSync(join(root, 'scripts/theme-editor-preview/overview.generated.json'),
  `{"version":${JSON.stringify(manifest.version)},"sections":[\n${rows(overview)}\n]}\n`);
console.log(`Overview ${overview.length} sections`);
