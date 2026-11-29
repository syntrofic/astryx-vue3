#!/usr/bin/env node
/**
 * scripts/release/gen-theme-source.mjs — generate the Vue theme source modules
 * (`packages/theme-<slug>/src/source.js` + `src/source.d.ts`) from the pinned
 * upstream `@astryxdesign/theme-<slug>@0.7.17` `dist/source.mjs` bundles.
 *
 * The upstream `.` export is the full theme source module: the unbuilt
 * `defineTheme(...)` result, the palette data, the icon registry and the
 * color-mode list. The upstream bundle is framework-neutral data except for
 * the icon registry, which it expresses as React JSX elements. The transform:
 *
 *   1. strips the `// src/icons.tsx` section (lucide-react/react imports, the
 *      JSX registry object) — verified to be the only React-dependent section;
 *   2. rewrites `@astryxdesign/core/theme` / `@astryxdesign/core/utils`
 *      imports to their `@syntrofic/core` equivalents;
 *   3. imports the Vue glyph registry from `./icons.mjs` under the same
 *      `<slug>IconRegistry` name the theme body references;
 *   4. appends the additive Vue packaging metadata (`themeName`, `themeMeta`,
 *      …) the workspace consumers already import — upstream's export surface
 *      (`colorModes`, `<slug>Theme`, `<slug>Palettes`, `<slug>IconRegistry`)
 *      is preserved exactly.
 *
 * Correctness is not assumed: `--verify` executes every generated module
 * against the workspace `@syntrofic/core` dist build and the upstream module
 * against upstream core, and compares every theme field by JSON. They must be
 * identical (icons excepted: same slot keys, different representation).
 *
 * Usage:
 *   node scripts/release/gen-theme-source.mjs            # write (idempotent)
 *   node scripts/release/gen-theme-source.mjs --check    # diff only, exit 1 on drift
 *   node scripts/release/gen-theme-source.mjs --verify   # write + execution parity check
 */

import {existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, symlinkSync, cpSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import os from 'node:os';
import {spawnSync} from 'node:child_process';

const root = fileURLToPath(new URL('../../', import.meta.url));
const reference = path.join(root, '.reference/node_modules/@astryxdesign');
const OFFICIAL_VERSION = '0.7.17';

/**
 * Display names and descriptions as `astryx theme list` reports them (the
 * upstream package.json `displayName` is the longer "<Name> Theme" form,
 * while the CLI — the surface the vendored metadata has always mirrored —
 * uses the short form). Parsed exactly like scripts/vendor-theme.mjs does.
 */
function listOfficialThemeMeta() {
  const cli = path.join(reference, 'cli/clients/cli/bin/astryx.mjs');
  const result = spawnSync(process.execPath, [cli, 'theme', 'list'], {
    cwd: path.join(root, '.reference'),
    encoding: 'utf8',
  });
  const meta = new Map();
  if (result.status !== 0) return meta;
  let current = null;
  for (const rawLine of result.stdout.split(/\r?\n/)) {
    const match = /^\s*([a-zA-Z][a-zA-Z0-9]*):\s*(.*?)\s*$/.exec(rawLine);
    if (!match) continue;
    const [, key, value] = match;
    if (key === 'slug') {
      current = {displayName: '', description: ''};
      meta.set(value, current);
    } else if (current && key === 'displayName') current.displayName = value;
    else if (current && key === 'description') current.description = value;
  }
  return meta;
}

const CHECK = process.argv.includes('--check');
const VERIFY = process.argv.includes('--verify') || !CHECK;

function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

function writeIfChanged(file, content, changed) {
  if (existsSync(file) && readFileSync(file, 'utf8') === content) return 'unchanged';
  if (CHECK) {
    changed.push(`${path.relative(root, file)} (${existsSync(file) ? 'differs' : 'missing'})`);
    return 'differs';
  }
  mkdirSync(path.dirname(file), {recursive: true});
  writeFileSync(file, content);
  return existsSync(file) ? 'updated' : 'created';
}

/**
 * Remove the `// src/icons.tsx` section: everything from the section comment
 * through the closing `};` of `var <slug>IconRegistry = {…}`. The brace scan
 * is string/template aware so braces inside literals cannot end it early.
 */
function stripIconSection(source, slug) {
  const sectionStart = source.indexOf('// src/icons.tsx');
  if (sectionStart < 0) throw new Error(`${slug}: icons.tsx section not found`);
  const varStart = source.indexOf(`var ${slug}IconRegistry = {`, sectionStart);
  if (varStart < 0) throw new Error(`${slug}: icon registry variable not found`);
  let depth = 0;
  let end = -1;
  let string = null;
  let escape = false;
  for (let index = source.indexOf('{', varStart); index < source.length; index += 1) {
    const char = source[index];
    if (string) {
      if (escape) escape = false;
      else if (char === '\\') escape = true;
      else if (char === string) string = null;
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      string = char;
      continue;
    }
    if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) {
        end = index;
        break;
      }
    }
  }
  if (end < 0) throw new Error(`${slug}: icon registry braces never balance`);
  let removeEnd = end + 1;
  while (removeEnd < source.length && source[removeEnd] !== '\n') removeEnd += 1;
  return source.slice(0, sectionStart) + source.slice(removeEnd + 1);
}

function transformSource(slug, upstream) {
  let body = stripIconSection(upstream, slug);
  if (/\bjsx\b|lucide-react|react\/jsx-runtime/.test(body)) {
    throw new Error(`${slug}: React-dependent code remains after the icons section`);
  }
  body = body.replaceAll('@astryxdesign/core/theme', '@syntrofic/core/theme');
  body = body.replaceAll('@astryxdesign/core/utils', '@syntrofic/core/utils');
  const exportMatch = body.match(/export\s*\{([^}]+)\};?\s*$/);
  if (!exportMatch) throw new Error(`${slug}: terminal export statement not found`);
  const exported = exportMatch[1].split(',').map(name => name.trim()).sort();
  // The upstream surface varies per theme: chocolate and matcha ship no
  // `<slug>Palettes` export; the rest do. Theme, colorModes and the icon
  // registry are constant.
  const required = [`${slug}IconRegistry`, `${slug}Theme`, 'colorModes'];
  for (const name of required) {
    if (!exported.includes(name)) throw new Error(`${slug}: missing export ${name} (has ${exported.join(', ')})`);
  }
  const unexpected = exported.filter(name => !required.includes(name) && name !== `${slug}Palettes`);
  if (unexpected.length) throw new Error(`${slug}: unexpected exports ${unexpected.join(', ')}`);
  return body;
}

function renderSourceModule(slug, meta, body) {
  const header = [
    '// Copyright (c) Meta Platforms, Inc. and affiliates.',
    `// Generated by scripts/release/gen-theme-source.mjs from @astryxdesign/theme-${slug}@${OFFICIAL_VERSION}`,
    '// dist/source.mjs — do not edit by hand. The Vue port executes the identical defineTheme',
    '// input through @syntrofic/core/theme; icons are the Vue glyph-data registry (./icons.mjs)',
    '// in place of the upstream React JSX registry, same slot keys.',
    '',
    `import { ${slug}IconRegistry } from "./icons.mjs";`,
  ].join('\n');
  const metadata = [
    '',
    '// ---------------------------------------------------------------------------',
    '// Vue packaging metadata — additive to the upstream export surface above.',
    '// ---------------------------------------------------------------------------',
    '',
    `/** 官方主题名（等同官方 defineTheme({name}) 的 name、theme.css 的 data-astryx-theme）。 */`,
    `export const themeName = ${JSON.stringify(slug)};`,
    '',
    `/** 官方 displayName（来自 astryx theme list）。 */`,
    `export const themeDisplayName = ${JSON.stringify(meta.displayName)};`,
    '',
    `/** 官方主题描述（来自 astryx theme list）。 */`,
    `export const themeDescription = ${JSON.stringify(meta.description)};`,
    '',
    `/** 官方支持的颜色模式（即上游导出 colorModes）。 */`,
    'export const themeColorModes = colorModes;',
    '',
    `/** 主题 CSS 入口。 */`,
    `export const themeCssPath = "@syntrofic/theme-${slug}/theme.css";`,
    '',
    `/** 主题字体入口（@font-face 定义，字体文件在包内 fonts/）。 */`,
    `export const themeFontsCssPath = "@syntrofic/theme-${slug}/fonts.css";`,
    '',
    `/** 官方来源与许可。 */`,
    'export const themeSource = {',
    `  package: "@astryxdesign/theme-${slug}",`,
    `  version: ${JSON.stringify(OFFICIAL_VERSION)},`,
    '  license: "MIT",',
    '};',
    '',
    `/** 主题元信息（供 Theme 组件 / 主题切换器使用）。 */`,
    'export const themeMeta = {',
    '  name: themeName,',
    '  displayName: themeDisplayName,',
    '  description: themeDescription,',
    '  colorModes: themeColorModes,',
    '  css: themeCssPath,',
    '  fontsCss: themeFontsCssPath,',
    '  source: themeSource,',
    '};',
    '',
    'export default themeMeta;',
    '',
  ].join('\n');
  return `${header}\n${body.trimEnd()}\n${metadata}`;
}

// ---------------------------------------------------------------------------
// Declaration generation
// ---------------------------------------------------------------------------

function literalType(value, indent) {
  const pad = '  '.repeat(indent);
  const inner = '  '.repeat(indent + 1);
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number') return String(value);
  if (Array.isArray(value)) {
    return `readonly [${value.map(item => literalType(item, indent + 1)).join(', ')}]`;
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value).map(
      ([key, item]) => `${inner}readonly ${JSON.stringify(key)}: ${literalType(item, indent + 1)};`,
    );
    return `{\n${entries.join('\n')}\n${pad}}`;
  }
  throw new Error(`unsupported palette value ${String(value)}`);
}

function renderDeclarations(slug, meta, paletteData) {
  const modes = meta.colorModes.map(mode => JSON.stringify(mode)).join(', ');
  return [
    '/**',
    ` * Generated declarations for @syntrofic/theme-${slug} (the \`.\` export).`,
    ' * Mirrors the upstream @astryxdesign surface: the unbuilt defineTheme result,',
    ' * the palette data, the icon registry and the color modes, plus the additive',
    ' * Vue packaging metadata. Regenerate: node scripts/release/gen-theme-source.mjs',
    ' */',
    "import type {ResolvedDefinedTheme} from '@syntrofic/core/theme';",
    "import type {IconRegistry} from '@syntrofic/core/Icon';",
    '',
    `export declare const colorModes: readonly [${modes}];`,
    `export declare const ${slug}Theme: ResolvedDefinedTheme<never>;`,
    `export declare const ${slug}IconRegistry: IconRegistry;`,
    ...(paletteData ? [`export declare const ${slug}Palettes: ${literalType(paletteData, 0)};`] : []),
    '',
    `export declare const themeName: ${JSON.stringify(slug)};`,
    `export declare const themeDisplayName: ${JSON.stringify(meta.displayName)};`,
    `export declare const themeDescription: ${JSON.stringify(meta.description)};`,
    `export declare const themeColorModes: readonly [${modes}];`,
    `export declare const themeCssPath: '@syntrofic/theme-${slug}/theme.css';`,
    `export declare const themeFontsCssPath: '@syntrofic/theme-${slug}/fonts.css';`,
    'export declare const themeSource: {',
    `  readonly package: '@astryxdesign/theme-${slug}';`,
    `  readonly version: '${OFFICIAL_VERSION}';`,
    "  readonly license: 'MIT';",
    '};',
    'export interface ThemeVendorMeta {',
    '  readonly name: typeof themeName;',
    '  readonly displayName: typeof themeDisplayName;',
    '  readonly description: typeof themeDescription;',
    '  readonly colorModes: typeof themeColorModes;',
    '  readonly css: typeof themeCssPath;',
    '  readonly fontsCss: typeof themeFontsCssPath;',
    '  readonly source: typeof themeSource;',
    '}',
    'export declare const themeMeta: ThemeVendorMeta;',
    'export default themeMeta;',
    '',
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Execution parity verification
// ---------------------------------------------------------------------------

async function verifyExecutionParity(records) {
  const tmp = path.join(os.tmpdir(), `syntrofic-theme-source-verify-${process.pid}`);
  rmSync(tmp, {recursive: true, force: true});
  mkdirSync(path.join(tmp, 'node_modules/@syntrofic/core'), {recursive: true});
  // Shim @syntrofic/core resolution to the workspace dist build. The export
  // conditions mirror the packed artifact (default → ESM dist entries).
  writeFileSync(path.join(tmp, 'node_modules/@syntrofic/core/package.json'), JSON.stringify({
    name: '@syntrofic/core',
    type: 'module',
    exports: {
      './theme': './dist/theme/index.js',
      './utils': './dist/utils/index.js',
    },
  }));
  cpSync(path.join(root, 'packages/core/dist'), path.join(tmp, 'node_modules/@syntrofic/core/dist'), {recursive: true});
  symlinkSync(path.join(root, 'node_modules/vue'), path.join(tmp, 'node_modules/vue'), 'junction');
  const failures = [];
  for (const {slug, sourceFile} of records) {
    try {
      const dir = path.join(tmp, slug);
      mkdirSync(dir, {recursive: true});
      cpSync(sourceFile, path.join(dir, 'source.mjs'));
      cpSync(path.join(root, 'packages', `theme-${slug}`, 'src/icons.mjs'), path.join(dir, 'icons.mjs'));
      const vue = await import(pathToFileURL(path.join(dir, 'source.mjs')).href);
      const upstream = await import(pathToFileURL(path.join(reference, `theme-${slug}`, 'dist/source.mjs')).href);
      const vueTheme = vue[`${slug}Theme`];
      const upstreamTheme = upstream[`${slug}Theme`];
      if (!vueTheme || !upstreamTheme) throw new Error('theme export missing');
      const fields = ['tokens', 'components', 'localTokens', '__inputTokens', '__onDark', '__onLight',
        '__adaptations', '__adaptationRules', '__axes', '__localTokenOwners', '__localTokenLineage'];
      const differ = fields.filter(field => JSON.stringify(upstreamTheme[field]) !== JSON.stringify(vueTheme[field]));
      if (differ.length) throw new Error(`defineTheme result differs: ${differ.join(', ')}`);
      const upstreamPalettes = upstream[`${slug}Palettes`];
      if (upstreamPalettes !== undefined && JSON.stringify(upstreamPalettes) !== JSON.stringify(vue[`${slug}Palettes`])) {
        throw new Error('palette data differs');
      }
      if (upstreamPalettes === undefined && vue[`${slug}Palettes`] !== undefined) {
        throw new Error('vue module exports palettes the upstream module does not');
      }
      if (JSON.stringify(upstream.colorModes) !== JSON.stringify(vue.colorModes)) {
        throw new Error('colorModes differs');
      }
      const upstreamSlots = Object.keys(upstream[`${slug}IconRegistry`]).sort();
      const vueSlots = Object.keys(vue[`${slug}IconRegistry`]).sort();
      if (upstreamSlots.join(',') !== vueSlots.join(',')) throw new Error('icon slot keys differ');
      if (!vueTheme.icons || Object.keys(vueTheme.icons).length === 0) throw new Error('theme.icons missing');
    } catch (error) {
      failures.push(`${slug}: ${error.message}`);
    }
  }
  rmSync(tmp, {recursive: true, force: true});
  return failures;
}

// ---------------------------------------------------------------------------

async function main() {
  const themeDirs = readdirSync(path.join(root, 'packages'))
    .filter(name => /^theme-[a-z0-9-]+$/.test(name))
    .sort();
  const changed = [];
  const records = [];
  const cliMeta = listOfficialThemeMeta();
  for (const directory of themeDirs) {
    const slug = directory.slice('theme-'.length);
    const upstreamDir = path.join(reference, directory);
    const manifest = readJson(path.join(upstreamDir, 'package.json'));
    if (manifest.version !== OFFICIAL_VERSION) {
      throw new Error(`${directory}: expected upstream ${OFFICIAL_VERSION}, got ${manifest.version}`);
    }
    const upstreamSource = readFileSync(path.join(upstreamDir, 'dist/source.mjs'), 'utf8');
    const body = transformSource(slug, upstreamSource);

    // Palette literal types come from the executed upstream module: the data
    // is static, and executing the official bundle is the ground truth.
    const upstreamModule = await import(pathToFileURL(path.join(upstreamDir, 'dist/source.mjs')).href);
    const paletteData = upstreamModule[`${slug}Palettes`];
    const colorModes = [...upstreamModule.colorModes];
    if (!colorModes.length) throw new Error(`${slug}: upstream colorModes missing`);

    const cli = cliMeta.get(slug);
    const meta = {
      displayName: cli?.displayName || manifest.displayName,
      description: cli?.description || manifest.description,
      colorModes,
    };
    const sourceFile = path.join(root, 'packages', directory, 'src/source.js');
    const declarationFile = path.join(root, 'packages', directory, 'src/source.d.ts');
    const sourceContent = renderSourceModule(slug, meta, body);
    const declarationContent = renderDeclarations(slug, meta, paletteData);
    for (const [file, content] of [[sourceFile, sourceContent], [declarationFile, declarationContent]]) {
      const state = writeIfChanged(file, content, changed);
      if (!CHECK && state !== 'unchanged') changed.push(`${path.relative(root, file)} (${state})`);
    }
    records.push({slug, sourceFile});
  }

  if (CHECK) {
    if (changed.length) {
      console.error(`gen-theme-source drift:\n${changed.map(item => `  - ${item}`).join('\n')}`);
      process.exitCode = 1;
      return;
    }
    console.log(`gen-theme-source: ${records.length} theme source modules up to date`);
    return;
  }

  console.log(`gen-theme-source: wrote ${records.length} theme source modules (${changed.length ? changed.join('; ') : 'all unchanged'})`);
  if (VERIFY) {
    if (!existsSync(path.join(root, 'packages/core/dist/theme/index.js'))) {
      console.warn('gen-theme-source: skipping execution parity — packages/core/dist is not built');
      return;
    }
    const failures = await verifyExecutionParity(records);
    if (failures.length) {
      console.error(`execution parity FAILED:\n${failures.map(item => `  - ${item}`).join('\n')}`);
      process.exitCode = 1;
      return;
    }
    console.log(`execution parity: ${records.length}/${records.length} themes match upstream defineTheme output field-for-field`);
  }
}

try {
  await main();
} catch (error) {
  console.error(`gen-theme-source: ${error.message}`);
  process.exitCode = 1;
}
