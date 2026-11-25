// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {copyFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {buildRegistry, serializeRegistry} from '../../../../../../.reference/node_modules/@astryxdesign/cli/foundation/xle/registry.mjs';
import {discoverTemplates} from '../../../../../../.reference/node_modules/@astryxdesign/cli/api/template/template.mjs';

const reference = new URL('../../../../../../.reference/', import.meta.url);
const cli = new URL('node_modules/@astryxdesign/cli/', reference);
const vendor = new URL('./layout-dsl-vendor/', import.meta.url);
const cwd = fileURLToPath(reference);
const modules = [
  ...['browser', 'expand', 'parse', 'print', 'registry-core', 'splice', 'validate'].flatMap(name =>
    [`xle/${name}.mjs`, `xle/${name}.d.mts`]),
  'xle/browser.d.ts', 'xle/xle-ast.ts', 'text/compare-text.mjs', 'text/levenshtein.mjs',
];
for (const directory of ['xle/', 'text/']) mkdirSync(new URL(directory, vendor), {recursive: true});
for (const file of modules) copyFileSync(new URL(`foundation/${file}`, cli), new URL(file, vendor));
copyFileSync(new URL('LICENSE', cli), new URL('LICENSE', vendor));

const registry = serializeRegistry(await buildRegistry({cwd}));
const templates = await discoverTemplates(cwd);
const blocks = templates.filter(template => template.type === 'block').map(template => ({
  dirName: template.dirName,
  description: template.description || '',
  category: template.category || '',
}));
writeFileSync(new URL('./layoutDslRegistry.generated.json', import.meta.url),
  JSON.stringify({generated: 'snapshot-layout-dsl.mjs', registry, blocks}) + '\n');
