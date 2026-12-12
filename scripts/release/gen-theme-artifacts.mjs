// Keep the built theme entry, its type augmentations and its SVG data on one release.
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildIconData} from '../gen-icons.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const check = process.argv.includes('--check');
const {lucideIconGlyphs, themeIconMappings, meta} = buildIconData();
if (meta.unparsed.length) throw new Error(JSON.stringify(meta.unparsed));
const read = file => readFileSync(file, 'utf8');
function emit(file, content) {
  if (existsSync(file) && read(file) === content) return;
  if (check) throw new Error('Stale theme artifact ' + file);
  writeFileSync(file, content);
}
for (const slug of meta.themes) {
  const name = 'theme-' + slug;
  const src = join(root, 'packages', name, 'src');
  const dir = join(root, '.reference/node_modules/@astryxdesign', name, 'dist');
  const {version} = JSON.parse(read(join(dir, '../package.json')));
  if (version !== meta.officialCoreVersion) throw new Error(name + ' version mismatch');
  const registry = Object.fromEntries(Object.entries(themeIconMappings[slug]).map(([key, icon]) => {
    if (!lucideIconGlyphs[icon]) throw new Error(name + ' unknown glyph ' + icon);
    return [key, lucideIconGlyphs[icon]];
  }));
  emit(join(src, 'icons.mjs'), `/**
 * Generated Vue data equivalent of @astryxdesign/${name}@${version} dist/icons.mjs.
 * lucide-react elements are represented as Syntrofic IconGlyph data.
 */
export const ${slug}IconRegistry = ${JSON.stringify(registry, null, 2)};
`);
  const built = read(join(dir, slug + '.js'));
  if (!built.includes('from "./icons.mjs"') || /^import .*from ["'](?!\.\/icons\.mjs)/m.test(built)) {
    throw new Error(name + ' unexpected built dependencies');
  }
  emit(join(src, 'built.js'), built);
  let types = `/**
 * Generated Vue-compatible declarations for @syntrofic/${name}/built.
 */
import type {DefinedTheme} from '@syntrofic/core/theme';
import type {IconRegistry} from '@syntrofic/core/Icon';

export declare const ${slug}IconRegistry: IconRegistry;
export declare const ${slug}Theme: DefinedTheme & {
  readonly name: '${slug}';
  readonly __built: true;
};
`;
  const modes = built.match(/^export const colorModes = (\[.*?\]);/m);
  if (modes) types += `export declare const colorModes: readonly ${modes[1]};\n`;
  const variants = join(dir, slug + '.variants.d.ts');
  if (existsSync(variants)) {
    const source = read(variants);
    const modules = [...source.matchAll(/^declare module '@astryxdesign\/core\/(\w+)' (\{[\s\S]*?^\})/gm)];
    if (!modules.length || modules.length !== source.match(/^declare module/gm)?.length) {
      throw new Error(name + ' unrecognized module augmentation');
    }
    types += '\n// Also augment the real path used by workspace-linked source consumers.\n';
    for (const [, target, body] of modules) {
      types += `declare module '@syntrofic/core/${target}' ${body}\n\n`;
      types += `declare module '../../core/src/components/${target}/index.ts' ${body}\n\n`;
    }
  }
  emit(join(src, 'built.d.ts'), types.trimEnd() + '\n');
}
console.log('Verified built themes and icon registries', meta.themes.length);
