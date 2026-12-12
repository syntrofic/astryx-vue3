#!/usr/bin/env node
// Acceptance runs outside the checkout so the application's resolver cannot fall back
// to a workspace copy of @syntrofic/* or to an undeclared dependency of the repo.
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {
  existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync,
  statSync, symlinkSync, writeFileSync,
} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, extname, join, resolve, sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {extract} from 'tar';
import {build} from 'vite';
import {listVueSwizzleTargets} from '../swizzle/registry.mjs';
import {archive, folder, modules, output, readJson, root, sha256, themes, version, writeJson} from './github-shared.mjs';

const file = join(output, archive);
const read = path => readFileSync(path, 'utf8');
assert.equal(read(join(output, 'SHA256SUMS')).trim(), `${sha256(file)}  ${archive}`, 'Archive digest mismatch');
const app = mkdtempSync(join(tmpdir(), 'astryx-app-'));
const vendor = join(app, 'vendor', folder);
const deps = join(app, 'node_modules');
const run = (...args) => execFileSync(process.execPath, args, {cwd: app, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']});

function supply(name, packageRoot = root) {
  const path = join(deps, name);
  if (existsSync(path)) return;
  const target = realpathSync(join(packageRoot, 'node_modules', name));
  assert.equal(readJson(join(target, 'package.json')).name, name);
  mkdirSync(dirname(path), {recursive: true});
  symlinkSync(target, path, 'junction');
}

function checkModules() {
  const release = readJson(join(vendor, 'release.json'));
  assert.deepEqual(release.modules, modules);
  assert.equal(release.version, version);
  const specifiers = new Set();
  for (const name of modules) {
    const dir = join(vendor, name);
    const manifest = readJson(join(dir, 'package.json'));
    assert.equal(manifest.name, `@syntrofic/${name}`);
    assert.equal(manifest.version, version);
    assert.equal(manifest.private, true);
    assert(!JSON.stringify(manifest).includes('workspace:'));
    for (const dependency of Object.keys({...manifest.dependencies, ...manifest.peerDependencies})) {
      if (!dependency.startsWith('@syntrofic/')) supply(dependency, join(root, 'packages', name));
    }
    function validate(entry) {
      if (typeof entry === 'string') {
        assert(entry.startsWith('./') && !entry.includes('../'), entry);
        if (!entry.includes('*')) assert(statSync(join(dir, entry)).isFile(), entry);
      } else Object.values(entry).forEach(validate);
    }
    for (const [key, entry] of Object.entries(manifest.exports ?? {})) {
      validate(entry);
      if (name === 'cli' || key.includes('*') || key.endsWith('.css') || key.endsWith('.mjs')) continue;
      specifiers.add(key.replace(/^\./, manifest.name));
    }
    if (name.startsWith('theme-')) {
      const fonts = read(join(dir, 'fonts.css')).matchAll(/url\(['"]?\.\/fonts\/([^'")]+)['"]?\)/g);
      for (const [, font] of fonts) assert(statSync(join(dir, 'fonts', font)).size > 0);
      assert(readdirSync(join(dir, 'fonts')).some(item => item.endsWith('.LICENSE.txt')));
      for (const asset of ['theme.css', 'fonts.css']) {
        const path = asset === 'theme.css' ? 'dist/theme.css' : asset;
        assert.equal(sha256(join(dir, path)), sha256(join(root, 'packages', name, 'src', asset)));
      }
    }
  }
  const core = join(vendor, 'core');
  for (const key of ['components', 'components/CodeBlock/languages']) {
    for (const item of readdirSync(join(core, 'src', key))) {
      if (!existsSync(join(core, 'src', key, item, 'index.ts'))) continue;
      const name = key === 'components' ? item : `CodeBlock/languages/${item}`;
      assert(existsSync(join(core, 'dist-types/components', name, 'index.d.ts')), name);
      specifiers.add(`@syntrofic/core/${name}`);
      if (key === 'components') assert(existsSync(join(core, 'dist/css', `${name}.css`)), name);
    }
  }
  for (const file of readdirSync(join(core, 'src/i18n/generated-locales'))) {
    if (!file.endsWith('.generated.ts')) continue;
    const base = file.slice(0, -3);
    assert(existsSync(join(core, 'dist-types/i18n/generated-locales', `${base}.d.ts`)), base);
    specifiers.add(`@syntrofic/core/locales/${base}`);
    specifiers.add(`@syntrofic/core/locales/${base}.js`);
  }
  assert(read(join(core, 'dist/core.css')).startsWith('@layer reset, astryx-base, astryx-theme;'));
  return [...specifiers];
}

async function verifyCLI() {
  const cli = (...args) => process.platform === 'win32'
    ? execFileSync('cmd.exe', ['/d', '/c', 'node_modules\\.bin\\syntrofic.cmd', ...args], {cwd: app, encoding: 'utf8'})
    : run('node_modules/.bin/syntrofic', ...args);
  assert.equal(cli('--version').trim(), version);
  const aliasVersion = process.platform === 'win32'
    ? execFileSync('cmd.exe', ['/d', '/c', 'node_modules\\.bin\\astryx.cmd', '--version'], {cwd: app, encoding: 'utf8'})
    : run('node_modules/.bin/astryx', '--version');
  assert.equal(aliasVersion.trim(), version);
  assert(JSON.parse(cli('swizzle', '--list', '--package', '@astryxdesign/lab', '--json')).data.includes('Tour'));
  cli('init');
  cli('doctor');
  assert.match(cli('component', 'Button'), /Button/);
  assert.match(cli('template', '--list'), /dashboard/);
  const {releaseSwizzleSource} = await import(pathToFileURL(join(vendor, 'cli/src/swizzle.mjs')));
  const source = releaseSwizzleSource();
  const key = ({component, packageName, exportPath}) => ({component, packageName, exportPath});
  assert.deepEqual(source.targets.map(key), listVueSwizzleTargets(root).map(key));
  for (const target of source.targets) assert.equal(source.plan(target).version, version);
  const result = JSON.parse(cli('swizzle', 'CodeBlock', '--output', './src/local', '--json'));
  assert(result.data.filesCopied > 0);
  for (const path of ['index.ts', 'src/components/CodeBlock/CodeBlock.vue']) {
    assert(existsSync(join(app, 'src/local/CodeBlock', path)), path);
  }
}

function verifyLinks() {
  const path = join(vendor, 'link.mjs');
  function conflict(existing, ...args) {
    const result = spawnSync(process.execPath, [path, ...args], {cwd: app, encoding: 'utf8'});
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Refusing to overwrite/);
    assert.equal(read(join(existing, 'keep')), 'unrelated install');
    assert(!existsSync(join(deps, '@syntrofic/core')), 'Conflict left a partial installation');
    assert(!existsSync(join(deps, '@astryxdesign/core')), 'Conflict left partial aliases');
  }
  const existing = join(deps, '@syntrofic', modules.at(-1));
  mkdirSync(existing, {recursive: true});
  writeFileSync(join(existing, 'keep'), 'unrelated install');
  conflict(existing);
  rmSync(existing, {recursive: true});
  const installed = join(deps, '@astryxdesign', modules.at(-1));
  mkdirSync(installed, {recursive: true});
  writeFileSync(join(installed, 'keep'), 'unrelated install');
  conflict(installed, '--astryx');
  run(path); // The default must leave the original scope alone.
  assert.equal(read(join(installed, 'keep')), 'unrelated install');
  assert(!existsSync(join(deps, '@astryxdesign/core')));
  rmSync(installed, {recursive: true});
  run(path, '--astryx');
  run(path, '--astryx'); // idempotent on reinstall
  run(path); // Never remove aliases when called without the flag.
  for (const name of modules) {
    for (const scope of ['@syntrofic', '@astryxdesign']) {
      assert.equal(realpathSync(join(deps, scope, name)), realpathSync(join(vendor, name)));
    }
  }
}

async function verifyConsumer() {
  writeJson(join(app, 'package.json'), {name: 'vue-app', type: 'module', private: true});
  supply('vue');
  // First prove that Core can be rendered before any local @syntrofic link exists.
  run('--input-type=module', '-e', `
    import {createSSRApp, h} from 'vue';
    import {renderToString} from 'vue/server-renderer';
    import {Button} from './vendor/astryx-vue3/core/dist/index.js';
    const html = await renderToString(createSSRApp({render: () => h(Button, {label: 'offline'})}));
    if (!html.includes('offline') || !html.includes('astryx-button')) throw new Error(html);
  `);
  const imports = checkModules();
  verifyLinks();
  run('--input-type=module', '-e', `
    import assert from 'node:assert/strict';
    import {createRequire} from 'node:module';
    const require = createRequire(import.meta.url);
    const core = await import('@syntrofic/core');
    const lab = await import('@syntrofic/lab');
    const {createSSRApp, h} = await import('vue');
    const {renderToString} = await import('vue/server-renderer');
    const {Button} = await import('@astryxdesign/core/Button');
    assert.equal(Button, core.Button);
    const html = await renderToString(createSSRApp({render: () => h(Button, {label: 'alias'})}));
    assert(html.includes('alias') && html.includes('astryx-button'), html);
    for (const path of ['core/reset.css', 'core/astryx.css', 'core/tailwind-theme.css',
        'lab/lab.css', 'charts/charts.css', 'richtext/richtext.css', 'richtext/markdown',
        'core/docs.mjs', 'core/groups.doc.mjs', 'core/locales/en.json']) {
      assert.equal(import.meta.resolve('@astryxdesign/' + path), import.meta.resolve('@syntrofic/' + path));
    }
    assert.equal(import.meta.resolve('@astryxdesign/core/astryx.css'), import.meta.resolve('@syntrofic/core/styles.css'));
    for (const component of ['CommentPin', 'SelectableCardGroup', 'TransferList']) {
      assert(core[component], component);
      assert.equal(core[component], lab[component], component);
      assert.equal(core[component], (await import('@syntrofic/core/' + component))[component], component);
    }
    for (const path of ${JSON.stringify(imports)}) {
      assert(import.meta.resolve(path).includes('/vendor/astryx-vue3/'), path);
      const alias = path.replace('@syntrofic/', '@astryxdesign/');
      assert.equal(import.meta.resolve(alias), import.meta.resolve(path), alias);
      assert.equal(await import(alias), await import(path), alias);
    }
    for (const slug of ${JSON.stringify(themes)}) {
      const name = '@syntrofic/theme-' + slug;
      assert(require(name)[slug + 'Theme'].tokens);
      assert.equal(require('@astryxdesign/theme-' + slug), require(name));
      for (const asset of ['theme.css', 'fonts.css']) {
        assert.equal(import.meta.resolve('@astryxdesign/theme-' + slug + '/' + asset), import.meta.resolve(name + '/' + asset));
      }
      assert((await import(name + '/built'))[slug + 'Theme'].__built);
    }
  `);
  console.log(`${imports.length} native ESM imports through both scopes, seven theme descriptors, fonts, CSS and direct SSR passed.`);

  const entry = join(app, 'consumer.ts');
  writeFileSync(entry, `
    import {Button, Theme} from '@syntrofic/core';
    import {Button as AliasButton} from '@astryxdesign/core/Button';
    import {SelectableCardGroup} from '@astryxdesign/core/SelectableCardGroup';
    import {Tour, TourStep} from '@astryxdesign/lab';
    import {Chart as AliasChart} from '@astryxdesign/charts';
    import {RichTextView as AliasRichTextView} from '@astryxdesign/richtext';
    import {VegaChart as AliasVegaChart} from '@astryxdesign/vega';
    import {neutralTheme as AliasTheme} from '@astryxdesign/theme-neutral/built';
    import '@astryxdesign/core/reset.css';
    import '@astryxdesign/core/astryx.css';
    import '@astryxdesign/lab/lab.css';
    import '@astryxdesign/charts/charts.css';
    import '@astryxdesign/richtext/richtext.css';
    import '@astryxdesign/theme-neutral/theme.css';
    import '@astryxdesign/theme-neutral/fonts.css';
    const step: TourStep = {id: 'one', title: 'First'};
    import type {ButtonProps} from '@syntrofic/core/Button';
    import {java} from '@syntrofic/core/CodeBlock/languages/java';
    import {bandScale} from '@syntrofic/core/internal/chartScales';
    import {MediaPlayer} from '@syntrofic/lab';
    import {Chart} from '@syntrofic/charts';
    import {RichTextView} from '@syntrofic/richtext';
    import {VegaChart} from '@syntrofic/vega';
    import {neutralTheme} from '@syntrofic/theme-neutral/built';
    import '@syntrofic/core/reset.css';
    import '@syntrofic/core/styles.css';
    import '@syntrofic/theme-neutral/fonts.css';
    import '@syntrofic/theme-neutral/theme.css';
    const props: ButtonProps = {label: 'Archive', variant: 'primary'};
    // @ts-expect-error The declaration must reject invalid labels.
    const invalid: ButtonProps = {label: 42};
    const scale = bandScale(['example'], [0, 100]);
    // @ts-expect-error The archive also ships the scale's real string-domain declarations.
    scale(42);
    type Typed<T> = 0 extends (1 & T) ? never : T;
    const group: Typed<typeof SelectableCardGroup> = SelectableCardGroup;
    const legacyStep: Typed<typeof TourStep> = TourStep;
    // @ts-expect-error The component declaration must preserve the selection value type.
    const invalidSelection: InstanceType<typeof SelectableCardGroup>['$props']['value'] = 42;
    const components: [Typed<typeof Button>, Typed<typeof MediaPlayer>, Typed<typeof Chart>,
      Typed<typeof RichTextView>, Typed<typeof VegaChart>] = [Button, MediaPlayer, Chart, RichTextView, VegaChart];
    const aliases: [typeof Button, typeof Chart, typeof RichTextView, typeof VegaChart, typeof neutralTheme] =
      [AliasButton, AliasChart, AliasRichTextView, AliasVegaChart, AliasTheme];
    console.log(components, props, java.name, Theme, neutralTheme, aliases, step, Tour, group, legacyStep);
  `);
  // Include the public subpaths that are not reachable from the main barrels.
  writeFileSync(join(app, 'entries.ts'), imports.map((name, i) =>
    `type Entry${i} = typeof import(${JSON.stringify(name)});`).join('\n'));
  writeJson(join(app, 'tsconfig.json'), {
    compilerOptions: {strict: true, noEmit: true, skipLibCheck: false, noUncheckedSideEffectImports: true, target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler'},
    files: ['consumer.ts', 'entries.ts'],
  });
  execFileSync(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '-p', app], {cwd: app, stdio: 'inherit'});
  const builds = await build({
    configFile: false, root: app, logLevel: 'error',
    build: {write: false, minify: false, rollupOptions: {input: entry}},
  });
  const assets = [builds].flat().flatMap(build => build.output);
  assert(assets.some(item => item.fileName.endsWith('.css') && String(item.source).includes('.astryx-button')));
  assert(assets.some(item => item.fileName.endsWith('.woff2')));
  console.log('TypeScript and production Vite build passed.');
  await verifyCLI();
  console.log('CLI version, init, doctor, component, templates, all source plans and CodeBlock copy passed.');
}

async function verifyBrowser() {
  const {chromium} = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const mime = {'.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2'};
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      const path = resolve(vendor, '.' + decodeURIComponent(url.pathname));
      if (url.origin !== 'https://example.test' || !path.startsWith(vendor + sep) || !existsSync(path)) {
        errors.push(url.href);
        return route.abort();
      }
      await route.fulfill({path, contentType: mime[extname(path)]});
    });
    await page.goto('https://example.test/browser.html');
    assert.deepEqual(errors, []);
    await page.getByRole('button', {name: 'Clicks: 0'}).click({timeout: 10000});
    await page.getByRole('button', {name: 'Clicks: 1'}).waitFor({timeout: 5000});
    assert.deepEqual(errors, []);
    console.log('Static browser.html loaded and handled a click in Chromium with no network access.');
  } finally {
    await browser.close();
  }
}

try {
  const cwd = dirname(vendor);
  mkdirSync(cwd);
  await extract({
    file, cwd, strict: true, preserveOwner: false,
    filter: (path, entry) => {
      assert(path.startsWith(folder + '/') && !path.split('/').some(part => ['..', 'node_modules'].includes(part)), path);
      assert.equal(entry.type, 'File', path);
      return true;
    },
  });
  if (process.argv.includes('--browser')) await verifyBrowser();
  await verifyConsumer();
} finally {
  rmSync(app, {recursive: true, force: true});
}
