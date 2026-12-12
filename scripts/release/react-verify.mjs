#!/usr/bin/env node
// Run outside both checkouts. The host supplies the renderer, its type definitions
// and the optional Lexical / Vega integrations. Astryx and its runtime dependencies
// must resolve from the extracted GitHub archive without a package manager.
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {
  existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync,
  rmSync, statSync, symlinkSync, writeFileSync,
} from 'node:fs';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import {basename, dirname, join, resolve, sep} from 'node:path';

assert.equal(process.argv.length, 4, 'Usage: node react-verify.mjs <built upstream checkout> <archive.tar.gz>');
const [upstream, archive] = process.argv.slice(2).map(path => realpathSync(path));
const text = path => readFileSync(path, 'utf8');
const yaml = createRequire(join(upstream, 'package.json'))('yaml');
const {catalog} = yaml.parse(text(join(upstream, 'pnpm-workspace.yaml')));
const json = file => JSON.parse(text(file));
const manifest = dir => json(join(dir, 'package.json'));
const digest = file => createHash('sha256').update(readFileSync(file)).digest('hex');
assert.equal(text(join(dirname(archive), 'REACT-SHA256SUMS')).trim(), digest(archive) + '  ' + basename(archive));
const themes = ['neutral', 'butter', 'chocolate', 'gothic', 'matcha', 'stone', 'y2k'];
const slugs = ['core', 'lab', 'charts', 'richtext', 'vega', 'cli', 'build', ...themes.map(name => 'theme-' + name)];
const source = slug => join(upstream, 'packages', slug.replace(/^theme-/, 'themes/'));
const app = realpathSync(mkdtempSync(join(tmpdir(), 'astryx-react-consumer-')));
const vendor = join(app, '.astryx-vendor', 'astryx-react');
const deps = join(app, 'node_modules');
const host = new Set(['react', 'react-dom', '@stylexjs/stylex', '@babel/core',
  '@stylexjs/babel-plugin', '@stylexjs/unplugin', 'vite', 'lightningcss']);
// Babel is a peer of build, but the CLI must also keep its own locked Babel.
const cliDependencies = new Set(['@babel/core', '@stylexjs/babel-plugin']);
const external = id => host.has(id) && !cliDependencies.has(id);
const integrationPeer = /^(?:@lexical\/[^/]+|lexical|vega(?:-lite|-util)?)$/;
const env = {
  ...process.env, HOME: app, USERPROFILE: app, NODE_OPTIONS: '', NODE_PATH: '',
  CI: '1', NO_UPDATE_NOTIFIER: '1', NODE_DISABLE_COMPILE_CACHE: '1',
};
const options = {cwd: app, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 16 * 1024 * 1024};
const run = (...args) => execFileSync(process.execPath, args, options);
const write = (name, value) => writeFileSync(join(app, name), typeof value === 'string' ? value : JSON.stringify(value));

function extract() {
  const listing = execFileSync('tar', ['-tzf', archive], {...options, maxBuffer: 64 * 1024 * 1024});
  for (const path of listing.trimEnd().split('\n')) {
    assert(path.startsWith('astryx-react/') && !path.split('/').includes('..'), path);
  }
  mkdirSync(dirname(vendor));
  execFileSync('tar', ['-xzf', archive, '-C', dirname(vendor)], options);
  assert.equal(digest(join(vendor, 'LICENSE')), digest(join(upstream, 'LICENSE')));
  assert.deepEqual(readdirSync(join(vendor, 'node_modules/@astryxdesign')).sort(), slugs.slice().sort());
  const release = json(join(vendor, 'release.json'));
  assert.equal(release.ref, execFileSync('git', ['-C', upstream, 'rev-parse', 'HEAD'], options).trim());
  assert.equal(basename(archive), 'astryx-react-v' + release.release + '.tar.gz');
  assert.deepEqual(release.modules.map(item => item.name).sort(), slugs.map(slug => '@astryxdesign/' + slug).sort());
  for (const {name, version, path, peers, platformDependencies} of release.modules) {
    const slug = name.split('/')[1];
    const dir = join(vendor, 'node_modules/@astryxdesign', slug);
    assert.equal(realpathSync(join(vendor, path)), dir);
    assert.equal(version, manifest(dir).version);
    assert.deepEqual(peers, manifest(dir).peerDependencies ?? {});
    if (slug === 'build') {
      assert.deepEqual(platformDependencies, {lightningcss: manifest(dir).dependencies.lightningcss});
    }
  }
  const bundled = new Set();
  for (const {name, version, path} of release.runtime) {
    const dir = realpathSync(join(vendor, path));
    assert(dir.startsWith(join(vendor, 'runtime') + sep), path);
    assert(!name.startsWith('@astryxdesign/') && !external(name) && !integrationPeer.test(name),
      'Bundled host peer ' + name);
    const pkg = manifest(dir);
    assert.equal(pkg.name, name);
    assert.equal(pkg.version, version);
    bundled.add(dir);
  }
  return bundled;
}

// A missing transitive dependency can be hidden by a lazy CLI command or by
// npm's flatter layout. Walk the actual links, including multiple versions.
function verifyRuntimeGraph(bundled) {
  for (const dir of bundled) {
    const pkg = manifest(dir);
    const required = new Set(Object.keys(pkg.dependencies ?? {}));
    for (const name of Object.keys(pkg.peerDependencies ?? {})) {
      if (!pkg.peerDependenciesMeta?.[name]?.optional) required.add(name);
    }
    for (const name of required) {
      if (external(name) || name.startsWith('@astryxdesign/') || pkg.optionalDependencies?.[name]) continue;
      const target = realpathSync(join(dir, 'node_modules', name));
      assert(bundled.has(target), 'Unexpected dependency outside runtime: ' + pkg.name + ' → ' + name);
    }
  }
}

// Resolve pnpm links by their physical paths. Don't copy an upstream node_modules
// directory, which would make a missing runtime dependency pass unnoticed.
function supply(name) {
  assert(host.has(name) || ['@types/react', '@types/react-dom'].includes(name), name);
  const roots = [upstream, ...slugs.map(source), join(upstream, 'apps/example-vite')];
  const found = roots.map(dir => join(dir, 'node_modules', name))
    .find(dir => existsSync(join(dir, 'package.json')));
  assert(found, 'Missing host peer in the upstream build: ' + name);
  const target = realpathSync(found);
  assert(target.startsWith(upstream + sep), 'Peer outside the upstream build: ' + target);
  assert.equal(manifest(target).name, name);
  mkdirSync(dirname(join(deps, name)), {recursive: true});
  symlinkSync(target, join(deps, name), 'junction');
}

function verifyPackage(slug, bundled) {
  const dir = join(vendor, 'node_modules/@astryxdesign', slug);
  const pkg = manifest(dir);
  const original = manifest(source(slug));
  if (slug === 'lab' || slug === 'charts') {
    for (const id of ['@types/d3-scale', '@types/d3-shape']) {
      const types = realpathSync(join(dir, 'node_modules', id));
      assert(bundled.has(types) && manifest(types).name === id, 'Missing public types for ' + slug + ': ' + id);
    }
  }
  assert.equal(pkg.name, '@astryxdesign/' + slug);
  assert.equal(pkg.version, original.version, pkg.name);
  assert.deepEqual(pkg.exports, original.exports, 'Changed public imports for ' + pkg.name);
  const peers = original.peerDependencies && Object.fromEntries(
    Object.entries(original.peerDependencies).map(([id, version]) =>
      [id, version === 'catalog:' ? catalog[id] : version]),
  );
  assert.deepEqual(pkg.peerDependencies, peers);
  assert.deepEqual(Object.keys(pkg.dependencies ?? {}).sort(), Object.keys(original.dependencies ?? {}).sort());
  for (const name of Object.keys(pkg.dependencies ?? {})) {
    if (slug === 'build' && name === 'lightningcss') {
      assert(!existsSync(join(dir, 'node_modules', name)), 'Build runner native binary must stay external');
      continue;
    }
    const runtime = realpathSync(join(dir, 'node_modules', name));
    assert(bundled.has(runtime), 'Unbundled runtime dependency: ' + name);
    assert.equal(manifest(runtime).name, name);
  }
  for (const name of Object.keys(pkg.peerDependencies ?? {})) {
    if (name.startsWith('@astryxdesign/')) {
      assert(slugs.includes(name.split('/')[1]), name);
    } else {
      assert(host.has(name) || integrationPeer.test(name), name);
      host.add(name);
    }
    assert(!existsSync(join(dir, 'node_modules', name)), 'Private peer copy: ' + name);
  }
  function checkTarget(target) {
    if (typeof target !== 'string') return Object.values(target).forEach(checkTarget);
    assert(target.startsWith('./') && !target.includes('../'), target);
    if (target.includes('*')) return;
    const file = realpathSync(join(dir, target));
    assert(file.startsWith(dir + sep) && statSync(file).isFile(), file);
    // Generated CLI files are deliberately removed from the checkout by postpack.
    if (slug !== 'cli' && (slug === 'build' || target.startsWith('./dist/') || target.endsWith('.css'))) {
      assert.equal(digest(file), digest(join(source(slug), target)), 'Changed build output: ' + file);
    }
  }
  checkTarget(pkg.exports);
  if (slug === 'core') {
    for (const folder of ['locales', 'dist/i18n/generated-locales']) {
      const files = readdirSync(join(source(slug), folder)).filter(file => /\.(?:json|js|d\.ts)$/.test(file));
      assert(files.length > 0, folder);
      for (const file of files) {
        assert.equal(digest(join(dir, folder, file)), digest(join(source(slug), folder, file)), file);
      }
    }
  }
  if (slug.startsWith('theme-')) {
    const urls = [...text(join(dir, 'fonts.css')).matchAll(/url\(['"]?(\.\/fonts\/[^'")]+)['"]?\)/g)];
    assert(urls.length > 0 && readdirSync(join(dir, 'fonts')).some(file => file.endsWith('.LICENSE.txt')), slug);
    for (const [, path] of urls) {
      assert.equal(digest(join(dir, path)), digest(join(source(slug), path)), path);
    }
  }
}

function linkAndCheck() {
  const link = join(vendor, 'link.mjs');
  // Neither global modules nor the upstream checkout may satisfy this import.
  run('--input-type=module', '-e', `
    import assert from 'node:assert/strict';
    assert.throws(() => import.meta.resolve('@astryxdesign/core'), {code: 'ERR_MODULE_NOT_FOUND'});
  `);
  const before = spawnSync(process.execPath, [link, '--check'], {cwd: app, env});
  assert.equal(before.status, 1, '--check should reject an unlinked app');
  assert(!existsSync(join(deps, '@astryxdesign')), '--check must not create links');
  run(link);
  run(link);
  run(link, '--check');
  for (const slug of slugs) {
    assert.equal(realpathSync(join(deps, '@astryxdesign', slug)), join(vendor, 'node_modules/@astryxdesign', slug));
  }
  const cli = (bin, ...args) => process.platform === 'win32'
    ? execFileSync('cmd.exe', ['/d', '/c', 'node_modules\\.bin\\' + bin + '.cmd', ...args], options)
    : execFileSync(join(deps, '.bin', bin), args, options);
  for (const bin of ['astryx', 'cli']) assert.equal(cli(bin, '--version').trim(), manifest(source('cli')).version);
  const info = JSON.parse(cli('astryx', 'component', 'Button', '--json'));
  assert.equal(info.package, '@astryxdesign/core');
  assert.equal(info.data.name, 'Button');
}

function verifyRuntime() {
  write('consumer.mjs', `
    import assert from 'node:assert/strict';
    import {readFileSync, realpathSync} from 'node:fs';
    import {join, sep} from 'node:path';
    import {fileURLToPath} from 'node:url';
    import {createElement} from 'react';
    import {renderToStaticMarkup} from 'react-dom/server';
    import {Button} from '@astryxdesign/core/Button';
    import {Theme} from '@astryxdesign/core/theme';
    import {neutralTheme} from '@astryxdesign/theme-neutral/built';
    import {Tour, MediaPlayer} from '@astryxdesign/lab';
    import {Chart, ChartAxis} from '@astryxdesign/charts';
    import {VegaChart, parseSchema} from '@astryxdesign/vega';
    import {RichTextEditor, RichTextView} from '@astryxdesign/richtext';
    import {markdownToEditorStateJSON, editorStateJSONToMarkdown} from '@astryxdesign/richtext/markdown';
    import {component, hook} from '@astryxdesign/cli/api';

    const root = join(process.cwd(), '.astryx-vendor/astryx-react/node_modules/@astryxdesign');
    let count = 0;
    for (const slug of ${JSON.stringify(slugs)}) {
      const dir = join(root, slug);
      const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
      for (const key of Object.keys(pkg.exports)) {
        if (key.includes('*')) continue;
        const id = pkg.name + key.slice(1);
        const file = realpathSync(fileURLToPath(import.meta.resolve(id)));
        assert(file.startsWith(dir + sep), 'Resolved outside the GitHub archive: ' + id);
        if (key.endsWith('.css')) {
          assert(readFileSync(file, 'utf8').trim().length > 0, id);
        } else if (slug === 'cli' ? key !== '.' : !key.endsWith('.mjs')) {
          await import(id);
          count++;
        }
      }
      if (slug.startsWith('theme-')) {
        const key = slug.slice(6) + 'Theme';
        assert((await import(pkg.name))[key].tokens);
        assert((await import(pkg.name + '/built'))[key].__built);
      }
    }
    const {default: build} = await import('@astryxdesign/build');
    assert.equal(typeof (await import('@astryxdesign/build/babel')).default, 'function');
    assert.equal((await import('@astryxdesign/build/postcss')).default.postcss, true);
    assert.equal((await import('@astryxdesign/build/next/postcss')).default.postcss, true);
    assert.equal(typeof (await import('@astryxdesign/build/next')).default.withAstryx, 'function');
    assert(build.babel(process.cwd()).plugins.length > 0);
    assert.equal(Object.keys(build.postcss(process.cwd()).plugins).length, 2);
    assert(realpathSync(join('node_modules/@astryxdesign/core/src/Button/index.ts')).split(sep).join('/')
      .includes('/node_modules/@astryxdesign/core/'), 'Source builds must keep the library layer');
    assert((await import('@astryxdesign/build/vite')).astryxStylex({dev: false}).length > 0);
    assert((await import('lightningcss')).transform({filename: 'test.css', code: Buffer.from('.a{color:red}')}).code.length);
    assert.equal((await import('@astryxdesign/core')).Button, Button);
    const button = await component('Button');
    assert.equal(button.type, 'component.detail');
    assert.equal(button.package, '@astryxdesign/core');
    assert.equal(button.data.name, 'Button');
    assert.equal((await hook('useMediaQuery')).type, 'hook.detail');
    for (const value of [Tour, MediaPlayer, Chart, ChartAxis, VegaChart, RichTextEditor, RichTextView]) assert(value);
    assert.equal(parseSchema('https://vega.github.io/schema/vega-lite/v6.json').library, 'vega-lite');
    const state = markdownToEditorStateJSON('Archive **check**');
    assert.equal(editorStateJSONToMarkdown(state).trim(), 'Archive **check**');
    const html = renderToStaticMarkup(createElement(Theme, {theme: neutralTheme},
      createElement(Button, {label: 'Archive', variant: 'primary'})));
    assert.match(html, /astryx-button/);
    assert.match(html, />Archive</);
    await import('@astryxdesign/core/locales/fr-FR.generated.js');
    const css = readFileSync(fileURLToPath(import.meta.resolve('@astryxdesign/core/astryx.css')), 'utf8');
    assert(css.includes('--color-border-control'));
    console.log(count + ' native ESM imports, build plugins, SSR, rich text, Vega, CLI, CSS and fonts passed.');
  `);
  process.stdout.write(run('consumer.mjs'));
}

function verifyTypes() {
  for (const name of ['@types/react', '@types/react-dom']) supply(name);
  write('consumer.tsx', `
    import {Button, type ButtonProps} from '@astryxdesign/core/Button';
    import {Button as RootButton} from '@astryxdesign/core';
    import {Theme} from '@astryxdesign/core/theme';
    import {neutralTheme} from '@astryxdesign/theme-neutral/built';
    import {Tour} from '@astryxdesign/lab';
    import {Chart} from '@astryxdesign/charts';
    import {VegaChart} from '@astryxdesign/vega';
    import {RichTextView} from '@astryxdesign/richtext';
    import {markdownToEditorStateJSON} from '@astryxdesign/richtext/markdown';
    import '@astryxdesign/core/reset.css';
    import '@astryxdesign/core/astryx.css';
    import '@astryxdesign/theme-neutral/theme.css';
    import '@astryxdesign/theme-neutral/fonts.css';
    const props: ButtonProps = {label: 'Archive', variant: 'primary'};
    // @ts-expect-error A number is not an accessible string label.
    const invalid: ButtonProps = {label: 42};
    export const app = <Theme theme={neutralTheme}><Button {...props}/><RootButton {...props}/></Theme>;
    export const extras = {Tour, Chart, VegaChart, RichTextView, state: markdownToEditorStateJSON('Archive')};
  `);
  write('tsconfig.json', {
    compilerOptions: {
      jsx: 'react-jsx', target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler',
      strict: true, noEmit: true, noUncheckedSideEffectImports: true, skipLibCheck: false,
      // Lexical 0.52 uses Disposable in its public extension types.
      lib: ['ES2022', 'DOM', 'DOM.Iterable', 'ESNext.Disposable'],
      types: ['react', 'react-dom'],
    },
    include: ['**/*.ts', '**/*.tsx'], exclude: ['node_modules'],
  });
  execFileSync(process.execPath, [join(upstream, 'node_modules/typescript/bin/tsc'), '-p', app],
    {...options, stdio: 'inherit'});
  console.log('Strict TSX consumer and negative ButtonProps type check passed.');
}

try {
  write('package.json', {name: 'astryx-react-consumer', type: 'module', private: true});
  const bundled = extract();
  for (const slug of slugs) verifyPackage(slug, bundled);
  verifyRuntimeGraph(bundled);
  for (const name of host) supply(name);
  linkAndCheck();
  verifyRuntime();
  verifyTypes();
} finally {
  rmSync(app, {recursive: true, force: true});
}
