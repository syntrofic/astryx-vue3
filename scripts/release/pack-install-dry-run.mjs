#!/usr/bin/env node

import {spawnSync} from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const packageDirs = [
  'core', 'lab', 'charts', 'richtext', 'vega',
  'theme-butter', 'theme-chocolate', 'theme-gothic', 'theme-matcha',
  'theme-neutral', 'theme-stone', 'theme-y2k',
];
const themePackageDirs = new Set(packageDirs.filter(directory => directory.startsWith('theme-')));
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';

function parseArgs(argv) {
  const options = {output: path.join(root, 'test-results/release-dry-run'), skipBuild: false};
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--output') options.output = path.resolve(argv[++index]);
    else if (argv[index] === '--skip-build') options.skipBuild = true;
    else throw new Error(`Unknown option: ${argv[index]}`);
  }
  return options;
}

function run(command, args, cwd, label = `${command} ${args.join(' ')}`) {
  const result = spawnSync(command, args, {cwd, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024});
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${label} failed in ${cwd}\n${result.stdout ?? ''}${result.stderr ?? ''}`);
  }
  return result.stdout;
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function distTargetForSource(key, source) {
  if (key === '.') return './dist/index.js';
  const clean = key.replace(/^\.\//, '');
  return path.posix.basename(source) === 'index.ts' ? `./dist/${clean}/index.js` : `./dist/${clean}.js`;
}

function rewriteRuntimeExports(manifest, packageName) {
  const replacements = [];
  for (const [key, value] of Object.entries(manifest.exports ?? {})) {
    if (!isPlainObject(value) || key.includes('*')) continue;
    const source = value.default;
    if (typeof source !== 'string' || !source.startsWith('./src/') || !/\.(?:ts|vue)$/.test(source)) continue;
    let target = null;
    if (key === '.') target = './dist/index.js';
    else if (packageName === '@syntrofic/core') target = distTargetForSource(key, source);
    else if (packageName === '@syntrofic/richtext' && key === './markdown') target = './dist/markdown.js';
    if (!target) continue;
    value.default = target;
    replacements.push({key, from: source, to: target});
  }
  if (packageName === '@syntrofic/core' && isPlainObject(manifest.exports?.['./*'])) {
    const wildcard = manifest.exports['./*'];
    const from = wildcard.default;
    wildcard.default = './dist/*/index.js';
    if (from !== wildcard.default) replacements.push({key: './*', from, to: wildcard.default});
  }
  return replacements;
}

function validatePackageTree(packageRoot, manifest, packageName, replacements) {
  const failures = [];
  for (const replacement of replacements) {
    if (replacement.key.includes('*')) continue;
    const target = path.join(packageRoot, replacement.to);
    if (!fs.existsSync(target)) failures.push(`${manifest.name}: missing runtime target ${replacement.to}`);
  }
  for (const [key, value] of Object.entries(manifest.exports ?? {})) {
    if (!isPlainObject(value) || key.includes('*')) continue;
    for (const [condition, target] of Object.entries(value)) {
      if (typeof target !== 'string' || !target.startsWith('./')) continue;
      if (!fs.existsSync(path.join(packageRoot, target))) {
        failures.push(`${manifest.name}: export ${key} condition ${condition} is missing ${target}`);
      }
    }
  }
  if (packageName === '@syntrofic/core') {
    const components = path.join(packageRoot, 'src/components');
    for (const entry of fs.readdirSync(components, {withFileTypes: true})) {
      if (!entry.isDirectory()) continue;
      const sourceIndex = path.join(components, entry.name, 'index.ts');
      const runtimeIndex = path.join(packageRoot, 'dist', entry.name, 'index.js');
      if (fs.existsSync(sourceIndex) && !fs.existsSync(runtimeIndex)) {
        failures.push(`${manifest.name}: missing compiled component entry dist/${entry.name}/index.js`);
      }
    }
    // Upstream exposes the CodeBlock language grammars as deep public subpaths
    // (`@astryxdesign/core/CodeBlock/languages/<lang>`). The `./*` wildcard
    // resolves them directory-style, so every shim directory in src must have
    // its compiled counterpart in the packed dist tree.
    const languages = path.join(components, 'CodeBlock/languages');
    if (fs.existsSync(languages)) {
      for (const entry of fs.readdirSync(languages, {withFileTypes: true})) {
        if (!entry.isDirectory()) continue;
        const sourceIndex = path.join(languages, entry.name, 'index.ts');
        const runtimeIndex = path.join(packageRoot, 'dist/CodeBlock/languages', entry.name, 'index.js');
        if (fs.existsSync(sourceIndex) && !fs.existsSync(runtimeIndex)) {
          failures.push(`${manifest.name}: missing compiled language entry dist/CodeBlock/languages/${entry.name}/index.js`);
        }
      }
    }
    // Types packaging: consumers resolve types through dist-types only, never
    // through the src type graph. The wildcard types target must be the
    // prebuilt declarations, every wildcard-visible index must have one, and
    // every emitted .vue module must carry its .vue.d.ts sibling or the
    // component's public type silently degrades to any under skipLibCheck.
    const wildcardTypes = manifest.exports?.['./*']?.types;
    if (wildcardTypes !== './dist-types/components/*/index.d.ts') {
      failures.push(`${manifest.name}: packed ./* types is ${wildcardTypes}, expected ./dist-types/components/*/index.d.ts`);
    }
    for (const entry of fs.readdirSync(components, {withFileTypes: true})) {
      if (!entry.isDirectory()) continue;
      const sourceIndex = path.join(components, entry.name, 'index.ts');
      const typesIndex = path.join(packageRoot, 'dist-types/components', entry.name, 'index.d.ts');
      if (fs.existsSync(sourceIndex) && !fs.existsSync(typesIndex)) {
        failures.push(`${manifest.name}: missing component types dist-types/components/${entry.name}/index.d.ts`);
      }
    }
    if (fs.existsSync(languages)) {
      for (const entry of fs.readdirSync(languages, {withFileTypes: true})) {
        if (!entry.isDirectory()) continue;
        const typesIndex = path.join(packageRoot, 'dist-types/components/CodeBlock/languages', entry.name, 'index.d.ts');
        if (!fs.existsSync(typesIndex)) {
          failures.push(`${manifest.name}: missing language types dist-types/components/CodeBlock/languages/${entry.name}/index.d.ts`);
        }
      }
    }
    const scanTypesCompleteness = directory => {
      for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
        const abs = path.join(directory, entry.name);
        if (entry.isDirectory()) {
          scanTypesCompleteness(abs);
        } else if (entry.name.endsWith('.vue') && !entry.name.includes('.test.') && !entry.name.includes('.fixtures.')) {
          const relative = path.relative(path.join(packageRoot, 'src'), abs).split(path.sep).join('/');
          const declaration = path.join(packageRoot, 'dist-types', `${relative}.d.ts`);
          if (!fs.existsSync(declaration)) {
            failures.push(`${manifest.name}: missing emitted declaration dist-types/${relative}.d.ts (the component type degrades to any without it)`);
          }
        }
      }
    };
    scanTypesCompleteness(components);
  }
  if (packageName === '@syntrofic/core') {
    const coreCssPath = path.join(packageRoot, 'dist/core.css');
    if (!fs.existsSync(coreCssPath)) {
      failures.push(`${manifest.name}: missing dist/core.css`);
    } else {
      const coreCss = fs.readFileSync(coreCssPath, 'utf8');
      if (!coreCss.startsWith('@layer reset, astryx-base, astryx-theme;')) {
        failures.push(`${manifest.name}: dist/core.css does not open with the public cascade-layer order`);
      }
      if (!coreCss.includes('--color-background-surface')) {
        failures.push(`${manifest.name}: dist/core.css does not contain the base token declarations`);
      }
    }
  }
  const themeMatch = /^@syntrofic\/theme-([a-z0-9-]+)$/.exec(packageName);
  if (themeMatch) {
    const slug = themeMatch[1];
    for (const required of [
      `dist/${slug}.js`, `dist/${slug}.d.ts`, 'dist/icons.mjs', 'dist/theme.css',
      // The `.` export is the full theme source module (upstream parity):
      // the unbuilt defineTheme result, palettes and the icon registry, in
      // both ESM and CommonJS form with their typing shims.
      'dist/source.mjs', 'dist/source.cjs', 'dist/source.d.ts', 'dist/source.d.cts',
      // Upstream package-root font layout.
      'fonts.css', 'fonts.css.d.ts', 'theme.css.d.ts',
    ]) {
      if (!fs.existsSync(path.join(packageRoot, required))) failures.push(`${manifest.name}: missing packaged theme artifact ${required}`);
    }
    const fontsDirectory = path.join(packageRoot, 'fonts');
    if (!fs.existsSync(fontsDirectory) || !fs.statSync(fontsDirectory).isDirectory()) {
      failures.push(`${manifest.name}: missing packaged font directory fonts`);
    } else if (!fs.readdirSync(fontsDirectory).some(file => file.endsWith('.woff2'))) {
      failures.push(`${manifest.name}: packaged font directory fonts holds no woff2 files`);
    }
    for (const excluded of ['src/fonts', 'src/fonts.css', 'src/fonts.css.d.ts']) {
      if (fs.existsSync(path.join(packageRoot, excluded))) {
        failures.push(`${manifest.name}: duplicate vendored font artifact ${excluded} leaked into the tarball`);
      }
    }
    const builtPath = path.join(packageRoot, `dist/${slug}.js`);
    if (fs.existsSync(builtPath) && !fs.readFileSync(builtPath, 'utf8').includes('"__built": true')) {
      failures.push(`${manifest.name}: dist/${slug}.js is not a built theme descriptor`);
    }
    const sourceCjsPath = path.join(packageRoot, 'dist/source.cjs');
    if (fs.existsSync(sourceCjsPath)) {
      const sourceCjs = fs.readFileSync(sourceCjsPath, 'utf8');
      if (!sourceCjs.includes(`require("@syntrofic/core/theme")`)) {
        failures.push(`${manifest.name}: dist/source.cjs does not require @syntrofic/core/theme as an external`);
      }
      if (/require\(["'](?:lucide-react|react|react\/jsx-runtime)["']\)/.test(sourceCjs) ||
          /from\s+["'](?:lucide-react|react\/jsx-runtime)["']/.test(sourceCjs)) {
        failures.push(`${manifest.name}: dist/source.cjs still references React`);
      }
    }
    const dotExport = manifest.exports?.['.'];
    if (isPlainObject(dotExport)) {
      if (dotExport.import?.default !== './dist/source.mjs' || dotExport.require?.default !== './dist/source.cjs') {
        failures.push(`${manifest.name}: packed "." export does not carry the upstream import/require source-module shape`);
      }
      if (dotExport.require?.types !== './dist/source.d.cts') {
        failures.push(`${manifest.name}: packed "." export require types is not ./dist/source.d.cts`);
      }
    }
    if (manifest.exports?.['./built']?.require !== `./dist/${slug}.js`) {
      failures.push(`${manifest.name}: packed "./built" export does not carry a require condition`);
    }
    if (manifest.exports?.['./fonts.css']?.default !== './fonts.css') {
      failures.push(`${manifest.name}: packed "./fonts.css" export does not resolve the package-root fonts.css`);
    }
    const fontsCssPath = path.join(packageRoot, 'fonts.css');
    if (fs.existsSync(fontsCssPath)) {
      const fontsCss = fs.readFileSync(fontsCssPath, 'utf8');
      const referenced = [...fontsCss.matchAll(/url\((['"]?)\.\/fonts\/([a-z0-9][a-z0-9._-]*\.woff2)\1\)/gi)].map(match => match[2]);
      for (const file of new Set(referenced)) {
        if (!fs.existsSync(path.join(fontsDirectory, file))) {
          failures.push(`${manifest.name}: fonts.css references missing fonts/${file}`);
        }
      }
    }
  }
  if (JSON.stringify(manifest).includes('workspace:')) {
    failures.push(`${manifest.name}: packed manifest still contains a workspace: protocol`);
  }
  if (!fs.existsSync(path.join(packageRoot, 'README.md'))) failures.push(`${manifest.name}: missing packaged README.md`);
  if (!fs.existsSync(path.join(packageRoot, 'LICENSE'))) failures.push(`${manifest.name}: missing packaged LICENSE`);
  return failures;
}

function packOne(directory, packDir, workDir) {
  const packageRoot = path.join(root, 'packages', directory);
  const sourceManifest = readJson(path.join(packageRoot, 'package.json'));
  const before = new Set(fs.existsSync(packDir) ? fs.readdirSync(packDir) : []);
  run(pnpm, ['pack', '--pack-destination', packDir], packageRoot, `pnpm pack ${sourceManifest.name}`);
  const created = fs.readdirSync(packDir).filter(file => file.endsWith('.tgz') && !before.has(file));
  if (created.length !== 1) throw new Error(`Expected one new tarball for ${sourceManifest.name}, found ${created.join(', ') || 'none'}`);
  const initialTarball = path.join(packDir, created[0]);
  const extractDir = path.join(workDir, directory);
  fs.mkdirSync(extractDir, {recursive: true});
  run('tar', ['-xzf', initialTarball, '-C', extractDir], root, `extract ${sourceManifest.name}`);
  const extractedRoot = path.join(extractDir, 'package');
  const manifestPath = path.join(extractedRoot, 'package.json');
  const manifest = readJson(manifestPath);
  const unpublishedRuntime = Object.entries(manifest.exports ?? {}).filter(([key, value]) =>
    isPlainObject(value) && typeof value.default === 'string' && value.default.startsWith('./src/') &&
    /\.(?:ts|vue)$/.test(value.default) && !key.includes('*'),
  ).map(([key]) => key);
  if (unpublishedRuntime.length || (manifest.name === '@syntrofic/core' && manifest.exports?.['./*']?.default !== './dist/*/index.js')) {
    throw new Error(`${manifest.name}: packed runtime exports still point at sources: ${unpublishedRuntime.join(', ') || './*'}`);
  }
  const replacements = rewriteRuntimeExports(manifest, manifest.name);
  if (replacements.length) throw new Error(`${manifest.name}: publishConfig runtime export rewrite was incomplete`);
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  const failures = validatePackageTree(extractedRoot, manifest, manifest.name, replacements);
  if (failures.length) throw new Error(failures.join('\n'));
  const finalTarball = path.join(packDir, `${manifest.name.replace('@', '').replace('/', '-')}-${manifest.version}-runtime.tgz`);
  fs.rmSync(finalTarball, {force: true});
  run('tar', ['-czf', finalTarball, '-C', extractDir, 'package'], root, `repack ${sourceManifest.name}`);
  return {
    directory,
    name: manifest.name,
    version: manifest.version,
    private: manifest.private === true,
    license: manifest.license ?? null,
    tarball: finalTarball,
    replacements: replacements.length,
  };
}

function writeConsumer(consumerDir, packages) {
  fs.rmSync(consumerDir, {recursive: true, force: true});
  fs.mkdirSync(path.join(consumerDir, 'src'), {recursive: true});
  const dependencies = Object.fromEntries([
    ...packages.map(pkg => [pkg.name, `file:${pkg.tarball}`]),
    ['vue', '3.5.46'],
  ]);
  writeJson(path.join(consumerDir, 'package.json'), {
    name: 'syntrofic-pack-install-dry-run-consumer',
    private: true,
    type: 'module',
    dependencies,
    devDependencies: {vite: '8.3.8', '@vitejs/plugin-vue': '6.0.11', '@vue/server-renderer': '3.5.46', typescript: '5.9.3'},
  });
  fs.writeFileSync(path.join(consumerDir, 'index.html'), '<div id="app"></div><script type="module" src="/src/main.ts"></script>\n');
  fs.writeFileSync(path.join(consumerDir, 'vite.config.ts'), `import {defineConfig} from 'vite';\nimport vue from '@vitejs/plugin-vue';\nexport default defineConfig({plugins: [vue()]});\n`);
  fs.writeFileSync(path.join(consumerDir, 'src/main.ts'), `import {createApp, h} from 'vue';
import {Button, DateInput, TextInput} from '@syntrofic/core';
import {Layer} from '@syntrofic/core/Layer';
import {bandScale} from '@syntrofic/core/internal/chartScales';
import {Theme} from '@syntrofic/core/theme';
import {MediaPlayer} from '@syntrofic/lab';
import {Chart} from '@syntrofic/charts';
import {RichTextView} from '@syntrofic/richtext';
import {VegaChart} from '@syntrofic/vega';
import {butterTheme} from '@syntrofic/theme-butter/built';
import {chocolateTheme} from '@syntrofic/theme-chocolate/built';
import {gothicTheme} from '@syntrofic/theme-gothic/built';
import {matchaTheme} from '@syntrofic/theme-matcha/built';
import {neutralTheme} from '@syntrofic/theme-neutral/built';
import {stoneTheme} from '@syntrofic/theme-stone/built';
import {y2kTheme} from '@syntrofic/theme-y2k/built';
import '@syntrofic/core/reset.css';
import '@syntrofic/core/astryx.css';
import '@syntrofic/theme-neutral/fonts.css';
import '@syntrofic/theme-neutral/theme.css';

const themes = [butterTheme, chocolateTheme, gothicTheme, matchaTheme, neutralTheme, stoneTheme, y2kTheme];
const checks = [Button, DateInput, TextInput, Layer, bandScale, MediaPlayer, Chart, RichTextView, VegaChart, ...themes];
if (checks.some(value => value == null)) throw new Error('A packaged export resolved empty');
if (themes.some(theme => theme.__built !== true || !theme.tokens || !theme.icons)) throw new Error('A packaged theme descriptor is incomplete');
createApp({render: () => h(Theme, {theme: neutralTheme}, () => h(Button, {label: 'pack smoke'}))}).mount('#app');
`);
  // The `.` export is the upstream-style theme source module: the unbuilt
  // defineTheme result, palettes, the icon registry and color modes. It is
  // exercised through the source export (not /built) in both ESM and CJS form.
  fs.writeFileSync(path.join(consumerDir, 'src/source-smoke.mjs'), `import {butterTheme, colorModes} from '@syntrofic/theme-butter';
import {neutralTheme, neutralPalettes, neutralIconRegistry} from '@syntrofic/theme-neutral';
import {gothicTheme, gothicPalettes} from '@syntrofic/theme-gothic';
import {y2kTheme, y2kPalettes} from '@syntrofic/theme-y2k';
import {chocolateTheme} from '@syntrofic/theme-chocolate';
import {matchaTheme} from '@syntrofic/theme-matcha';
import {stoneTheme, stonePalettes} from '@syntrofic/theme-stone';

const themes = {butterTheme, chocolateTheme, gothicTheme, matchaTheme, neutralTheme, stoneTheme, y2kTheme};
for (const [exportName, theme] of Object.entries(themes)) {
  if (!theme || typeof theme.name !== 'string' || !theme.tokens || !Object.keys(theme.tokens).length) {
    throw new Error(\`source module \${exportName} is not a defineTheme result\`);
  }
  if (!theme.icons || !Object.keys(theme.icons).length) throw new Error(\`source module \${exportName} lost its icon registry\`);
  if (!theme.__inputTokens || !Object.keys(theme.__inputTokens).length) {
    throw new Error(\`source module \${exportName} lost its unbuilt input tokens\`);
  }
  if (Object.values(theme.tokens).some(value => Array.isArray(value))) {
    throw new Error(\`source module \${exportName} is unbuilt: a token is still a [light, dark] tuple\`);
  }
}
if (!neutralPalettes?.neutral?.light || !neutralPalettes?.neutral?.dark) throw new Error('neutralPalettes incomplete');
if (!gothicPalettes || !y2kPalettes || !stonePalettes) throw new Error('a palette export resolved empty');
if (!neutralIconRegistry?.close) throw new Error('neutralIconRegistry incomplete');
if (JSON.stringify(colorModes) !== JSON.stringify(['light', 'dark'])) throw new Error('butter colorModes wrong');
console.log('source module smoke passed');
`);
  fs.writeFileSync(path.join(consumerDir, 'src/source-smoke.cjs'), `const {neutralTheme, neutralPalettes, neutralIconRegistry, colorModes} = require('@syntrofic/theme-neutral');
const {butterTheme} = require('@syntrofic/theme-butter');
const {gothicTheme, gothicPalettes} = require('@syntrofic/theme-gothic');
const {y2kTheme, y2kPalettes} = require('@syntrofic/theme-y2k');

if (!neutralTheme?.tokens || !Object.keys(neutralTheme.tokens).length) throw new Error('cjs neutralTheme incomplete');
if (!butterTheme?.tokens || !gothicTheme?.tokens || !y2kTheme?.tokens) throw new Error('cjs theme tokens incomplete');
if (!neutralPalettes?.neutral || !gothicPalettes || !y2kPalettes) throw new Error('cjs palettes incomplete');
if (!neutralIconRegistry?.close) throw new Error('cjs icon registry incomplete');
if (!Array.isArray(colorModes) || !colorModes.length) throw new Error('cjs colorModes incomplete');
console.log('cjs source module smoke passed');
`);
  fs.writeFileSync(path.join(consumerDir, 'src/ssr.ts'), `import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {Button, DateInput, TextInput} from '@syntrofic/core';
import {Layer} from '@syntrofic/core/Layer';
import {bandScale} from '@syntrofic/core/internal/chartScales';
import {MediaPlayer} from '@syntrofic/lab';
import {Chart} from '@syntrofic/charts';
import {RichTextView} from '@syntrofic/richtext';
import {VegaChart} from '@syntrofic/vega';
import {java} from '@syntrofic/core/CodeBlock/languages/java';
import {thrift} from '@syntrofic/core/CodeBlock/languages/thrift';
import {objectiveC} from '@syntrofic/core/CodeBlock/languages/objective-c';
import {butterTheme} from '@syntrofic/theme-butter/built';
import {chocolateTheme} from '@syntrofic/theme-chocolate/built';
import {gothicTheme} from '@syntrofic/theme-gothic/built';
import {matchaTheme} from '@syntrofic/theme-matcha/built';
import {neutralTheme} from '@syntrofic/theme-neutral/built';
import {stoneTheme} from '@syntrofic/theme-stone/built';
import {y2kTheme} from '@syntrofic/theme-y2k/built';

// Upstream exposes the nine grammars as deep subpaths; they must resolve
// through the packed production export map, not only in the workspace.
if (java?.name !== 'java' || thrift?.name !== 'thrift' || objectiveC?.name !== 'objective-c') {
  throw new Error('A packaged CodeBlock language subpath resolved wrong');
}
const checks = [Button, DateInput, TextInput, Layer, bandScale, MediaPlayer, Chart, RichTextView, VegaChart,
  butterTheme, chocolateTheme, gothicTheme, matchaTheme, neutralTheme, stoneTheme, y2kTheme];
if (checks.some(value => value == null)) throw new Error('A packaged export resolved empty');
const html = await renderToString(createSSRApp({render: () => h(Button, {label: 'pack smoke'})}));
if (!html.includes('pack smoke')) throw new Error('SSR output did not contain the smoke label');
console.log('ssr smoke passed');
`);
  // Types proof: consumers must typecheck against the packed prebuilt
  // declarations alone — no src type graph, no vue-tsc requirement. The
  // positive file must pass cleanly; the negative file must fail with the
  // deliberate errors, proving the types are really checked and not any.
  const typesCompilerOptions = {
    target: 'ES2022',
    module: 'ESNext',
    moduleResolution: 'Bundler',
    lib: ['ES2022', 'DOM'],
    strict: true,
    noUncheckedIndexedAccess: true,
    noEmit: true,
    skipLibCheck: true,
    verbatimModuleSyntax: true,
  };
  writeJson(path.join(consumerDir, 'tsconfig.types.json'), {
    compilerOptions: typesCompilerOptions,
    include: ['src/typeproof.ts'],
  });
  writeJson(path.join(consumerDir, 'tsconfig.types-negative.json'), {
    compilerOptions: typesCompilerOptions,
    include: ['src/typeproof-negative.ts'],
  });
  fs.writeFileSync(path.join(consumerDir, 'src/typeproof.ts'), `import {Button, TextInput, DateInput} from '@syntrofic/core';
import type {ButtonProps, ButtonVariant} from '@syntrofic/core/Button';
import {CodeBlock, tokenize} from '@syntrofic/core/CodeBlock';
import type {CodeBlockProps} from '@syntrofic/core/CodeBlock';
import {java} from '@syntrofic/core/CodeBlock/languages/java';
import {thrift} from '@syntrofic/core/CodeBlock/languages/thrift';
import {objectiveC} from '@syntrofic/core/CodeBlock/languages/objective-c';
import {Theme} from '@syntrofic/core/theme';
import {bandScale} from '@syntrofic/core/internal/chartScales';

const props: ButtonProps = {label: 'types ok'};
const variant: ButtonVariant = 'primary';
const blockProps: CodeBlockProps = {code: 'class A {}', language: java};
const langName: string = java.name;
const thriftName: string = thrift.name;
const objcName: string = objectiveC.name;
const tokens = tokenize('class A {}', 'java');
const scale = bandScale(['a', 'b'], [0, 100]);
void [Button, TextInput, DateInput, CodeBlock, Theme, props, variant, blockProps, tokens, scale, langName, thriftName, objcName];
console.log('types proof passed');
`);
  fs.writeFileSync(path.join(consumerDir, 'src/typeproof-negative.ts'), `import type {ButtonProps} from '@syntrofic/core/Button';
import {java} from '@syntrofic/core/CodeBlock/languages/java';

// Deliberate mistakes: a numeric label and a numeric language name. If the
// packed types degrade to any, tsc reports nothing here and the dry run fails.
const badProps: ButtonProps = {label: 42};
const wrongName: number = java.name;
void [badProps, wrongName];
`);
}

function contentType(file) {
  if (file.endsWith('.html')) return 'text/html;charset=utf-8';
  if (file.endsWith('.js') || file.endsWith('.mjs')) return 'text/javascript;charset=utf-8';
  if (file.endsWith('.css')) return 'text/css;charset=utf-8';
  if (file.endsWith('.svg')) return 'image/svg+xml';
  if (file.endsWith('.json') || file.endsWith('.map')) return 'application/json;charset=utf-8';
  return 'application/octet-stream';
}

function assertProductionCss(consumerDir) {
  const dist = path.join(consumerDir, 'dist');
  const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  const hrefs = [...html.matchAll(/href="([^"]+\.css)"/g)].map(match => match[1]);
  if (hrefs.length !== 1) throw new Error(`expected one production stylesheet, found ${hrefs.length}: ${hrefs.join(', ')}`);
  const cssPath = path.join(dist, hrefs[0].replace(/^\//, ''));
  const css = fs.readFileSync(cssPath, 'utf8');
  const positions = [css.indexOf('@layer reset'), css.indexOf('@layer astryx-base'), css.indexOf('@layer astryx-theme')];
  if (positions.some(position => position < 0) || !(positions[0] < positions[1] && positions[1] < positions[2])) {
    throw new Error(`production stylesheet layer order is wrong: ${positions.join(', ')}`);
  }
  if (!css.includes('--color-background-surface')) throw new Error('production stylesheet is missing base token declarations');
}

async function browserSmoke(consumerDir) {
  const dist = path.join(consumerDir, 'dist');
  const server = http.createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://localhost');
    const clean = url.pathname === '/' ? '/index.html' : url.pathname;
    const file = path.normalize(path.join(dist, clean));
    if (!file.startsWith(dist) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      response.statusCode = 404;
      response.end('not found');
      return;
    }
    response.setHeader('Content-Type', contentType(file));
    fs.createReadStream(file).pipe(response);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const {port} = server.address();
  const {chromium} = await import('playwright');
  let browser;
  try {
    browser = await chromium.launch();
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto(`http://127.0.0.1:${port}/`, {waitUntil: 'networkidle'});
    await page.waitForFunction(() => document.body.textContent?.includes('pack smoke'));
    const buttonMetrics = await page.evaluate(() => {
      const button = document.querySelector('.astryx-button');
      if (!button) return null;
      const style = getComputedStyle(button);
      return {paddingBlockStart: parseFloat(style.paddingBlockStart), fontSize: parseFloat(style.fontSize)};
    });
    if (!buttonMetrics || !(buttonMetrics.paddingBlockStart > 0) || !(buttonMetrics.fontSize > 0)) {
      throw new Error(`cascade-sensitive button metrics are wrong: ${JSON.stringify(buttonMetrics)}`);
    }
    if (errors.length) throw new Error(`browser console errors: ${errors.join(' | ')}`);
    return 'passed';
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const output = options.output;
  const packDir = path.join(output, 'pack');
  const workDir = path.join(output, 'work');
  const consumerDir = path.join(output, 'consumer');
  fs.rmSync(packDir, {recursive: true, force: true});
  fs.rmSync(workDir, {recursive: true, force: true});
  fs.mkdirSync(packDir, {recursive: true});
  fs.mkdirSync(workDir, {recursive: true});

  const buildLogs = [];
  if (!options.skipBuild) {
    for (const directory of packageDirs) {
      const packageRoot = path.join(root, 'packages', directory);
      if (themePackageDirs.has(directory)) run(process.execPath, ['build.mjs'], packageRoot, `build ${directory}`);
      else run(pnpm, ['build'], packageRoot, `build ${directory}`);
      buildLogs.push({directory, status: 'passed'});
    }
  }

  const packages = packageDirs.map(directory => packOne(directory, packDir, workDir));
  writeConsumer(consumerDir, packages);
  const installOutput = run(pnpm, ['install', '--ignore-scripts'], consumerDir, 'consumer pnpm install');
  const viteBin = path.join(consumerDir, 'node_modules', '.bin', process.platform === 'win32' ? 'vite.cmd' : 'vite');
  const buildOutput = run(viteBin, ['build'], consumerDir, 'consumer vite build');
  assertProductionCss(consumerDir);
  const ssrBuildOutput = run(viteBin, ['build', '--ssr', 'src/ssr.ts', '--outDir', 'dist-ssr'], consumerDir, 'consumer vite ssr build');
  const ssrEntry = path.join(consumerDir, 'dist-ssr', 'ssr.js');
  const ssrOutput = run(process.execPath, [ssrEntry], consumerDir, 'consumer SSR smoke');
  const sourceSmokeOutput = run(process.execPath, [path.join(consumerDir, 'src/source-smoke.mjs')], consumerDir, 'consumer source module smoke');
  const cjsSmokeOutput = run(process.execPath, [path.join(consumerDir, 'src/source-smoke.cjs')], consumerDir, 'consumer cjs source module smoke');
  // Types proof against the packed declarations: correct usage must typecheck
  // with plain tsc (no vue-tsc, no src type graph), and the deliberate errors
  // must be caught — proving types are checked, not silently any.
  const tscBin = path.join(consumerDir, 'node_modules', '.bin', process.platform === 'win32' ? 'tsc.cmd' : 'tsc');
  const typesStart = performance.now();
  run(tscBin, ['-p', 'tsconfig.types.json'], consumerDir, 'consumer types proof');
  const typesDurationMs = Math.round(performance.now() - typesStart);
  const negativeResult = spawnSync(tscBin, ['-p', 'tsconfig.types-negative.json'], {cwd: consumerDir, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024});
  if (negativeResult.error) throw negativeResult.error;
  if (negativeResult.status === 0) {
    throw new Error('consumer types negative proof passed cleanly — the packed types must be degrading to any');
  }
  const negativeOutput = `${negativeResult.stdout ?? ''}${negativeResult.stderr ?? ''}`;
  for (const expected of ["Type 'number' is not assignable to type 'string'", "Type 'string' is not assignable to type 'number'"]) {
    if (!negativeOutput.includes(expected)) {
      throw new Error(`consumer types negative proof did not report the expected error "${expected}":\n${negativeOutput}`);
    }
  }
  const browserOutput = await browserSmoke(consumerDir);
  const metadataWarnings = [];
  const versions = new Set(packages.map(pkg => pkg.version));
  if (versions.size !== 1) metadataWarnings.push(`package versions differ: ${packages.map(pkg => `${pkg.name}@${pkg.version}`).join(', ')}`);
  for (const pkg of packages) {
    if (pkg.private) metadataWarnings.push(`${pkg.name} is private and is not publication-ready`);
    if (!pkg.license) metadataWarnings.push(`${pkg.name} has no license field`);
  }
  const report = {
    type: 'syntrofic.release-dry-run/v1',
    status: 'passed',
    built: !options.skipBuild,
    packages: packages.map(({tarball, ...pkg}) => ({...pkg, tarball: path.relative(root, tarball)})),
    metadataWarnings,
    consumer: {
      install: 'passed',
      viteBuild: 'passed',
      ssrBuild: 'passed',
      typesProof: 'passed',
      typesProofDurationMs: typesDurationMs,
      typesNegativeProof: 'passed',
      ssrSmoke: ssrOutput.trim().split('\n').at(-1) ?? 'passed',
      sourceModuleSmoke: sourceSmokeOutput.trim().split('\n').at(-1) ?? 'passed',
      cjsSourceModuleSmoke: cjsSmokeOutput.trim().split('\n').at(-1) ?? 'passed',
      browserSmoke: browserOutput,
      installOutputTail: installOutput.trim().split('\n').slice(-12),
      buildOutputTail: buildOutput.trim().split('\n').slice(-12),
      ssrBuildOutputTail: ssrBuildOutput.trim().split('\n').slice(-12),
    },
  };
  writeJson(path.join(output, 'release-dry-run.json'), report);
  fs.writeFileSync(path.join(output, 'release-dry-run.md'), `# Release pack/install dry run\n\nStatus: **passed**\n\nPackages: ${packages.map(pkg => `${pkg.name}@${pkg.version}`).join(', ')}\n\nConsumer install: passed\nConsumer Vite build: passed\nConsumer SSR build/render: passed\nConsumer browser smoke: passed\n\nMetadata warnings: ${metadataWarnings.length ? metadataWarnings.join('; ') : 'none'}\n`);
  console.log(`release dry-run passed: ${path.join(output, 'release-dry-run.json')}`);
  for (const warning of metadataWarnings) console.warn(`metadata warning: ${warning}`);
}

try {
  main();
} catch (error) {
  console.error(error?.message ?? error);
  process.exitCode = 1;
}
