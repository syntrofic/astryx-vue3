#!/usr/bin/env node
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {
  chmodSync, copyFileSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync,
  readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync,
} from 'node:fs';
import {createRequire} from 'node:module';
import {basename, dirname, join, relative} from 'node:path';
import {create} from 'tar';
import ts from 'typescript';
import {archive, folder, integrations, modules, output, readJson, root, sha256, version, writeJson} from './github-shared.mjs';

const packages = join(root, 'packages');
const core = join(packages, 'core');
const info = name => readJson(join(packages, name, 'package.json'));
const read = file => readFileSync(file, 'utf8');
const tag = `v${version}`;
if (process.env.GITHUB_REF_TYPE === 'tag') assert.equal(process.env.GITHUB_REF_NAME, tag);
for (const name of modules) {
  const manifest = info(name);
  assert.equal(manifest.name, `@syntrofic/${name}`);
  assert.equal(manifest.version, version, `${name} and core must have the same version`);
}
assert(existsSync(join(core, 'dist-types/index.d.ts')), 'Run pnpm release:build before packing');

// Build declarations against Core's shipped entry points. Integration manifests in the
// workspace otherwise expose TypeScript source that requires a Vue compiler in the app.
function emitTypes(temp) {
  const paths = {};
  for (const [key, value] of Object.entries(info('core').publishConfig.exports)) {
    if (value.types) paths[key.replace(/^\./, '@syntrofic/core')] = [join(core, value.types)];
  }
  const config = join(temp, 'tsconfig.json');
  writeJson(config, {
    extends: join(root, 'tsconfig.base.json'),
    compilerOptions: {
      types: ['vite/client', 'node'], declaration: true, emitDeclarationOnly: true, paths,
      rootDir: packages, outDir: join(temp, 'types'),
    },
    include: integrations.flatMap(name => ['ts', 'vue'].map(ext => join(packages, name, `src/**/*.${ext}`))),
    exclude: ['**/*.test.*', '**/*.fixtures.*'].map(glob => join(packages, glob)),
  });
  execFileSync(process.execPath, [join(root, 'node_modules/vue-tsc/bin/vue-tsc.js'), '-p', config], {stdio: 'inherit'});
}

function stageModule(temp, name) {
  const source = join(packages, name);
  const dir = join(temp, folder, name);
  const {files, publishConfig, scripts, devDependencies, ...manifest} = info(name);
  const excluded = files.filter(entry => entry.startsWith('!')).map(entry => join(source, entry.slice(1)));
  for (const file of new Set([...files, 'README.md'])) {
    if (file.startsWith('!')) continue;
    if (file === 'palette.config.json' && !existsSync(join(source, file))) continue;
    cpSync(join(source, file), join(dir, file), {
      recursive: true,
      filter: path => {
        if (excluded.includes(path) || basename(path) === 'node_modules' || basename(path).startsWith('.')) return false;
        assert(!lstatSync(path).isSymbolicLink(), `Unexpected symlink: ${path}`);
        return true;
      },
    });
  }
  manifest.private = true;
  if (name !== 'cli') manifest.exports = publishConfig.exports;
  for (const [peer, range] of Object.entries(manifest.peerDependencies ?? {})) {
    if (range === 'workspace:*') manifest.peerDependencies[peer] = version;
  }
  if (integrations.includes(name)) {
    cpSync(join(temp, 'types', name, 'src'), join(dir, 'dist-types'), {recursive: true});
    for (const entry of Object.values(manifest.exports)) {
      if (entry.types) entry.types = entry.types.replace('./src/', './dist-types/').replace(/\.ts$/, '.d.ts');
    }
  }
  if (name === 'core') {
    delete manifest.dependencies['@types/d3-scale'];
    delete manifest.dependencies['d3-scale'];
    // Native ESM cannot load *.ts from node_modules. Keep both locale aliases usable.
    const localeDir = join(dir, 'src/i18n/generated-locales');
    mkdirSync(join(dir, 'dist/locales'), {recursive: true});
    for (const file of readdirSync(localeDir).filter(file => file.endsWith('.generated.ts'))) {
      const result = ts.transpileModule(read(join(localeDir, file)), {
        compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext},
      });
      writeFileSync(join(dir, 'dist/locales', file.replace(/\.ts$/, '.js')), result.outputText);
    }
    for (const key of ['./locales/*.generated', './locales/*.generated.js']) {
      manifest.exports[key] = {
        types: './dist-types/i18n/generated-locales/*.generated.d.ts',
        default: './dist/locales/*.generated.js',
      };
    }
    const guide = join(dir, 'docs.mjs');
    writeFileSync(guide, read(guide).replace('../../docs/templates.md', '../docs/templates.md'));
    writeFileSync(join(dir, 'dist/index.d.ts'), "export * from '../dist-types/index';\n");
  }
  // vue-tsc keeps relative stylesheet imports in declarations, even though
  // Vite bundles their contents. Type only files that exist in the source tree.
  if (name === 'core' || integrations.includes(name)) {
    const src = join(dir, 'src');
    for (const file of readdirSync(src, {recursive: true})) {
      if (!file.endsWith('.css')) continue;
      const types = join(dir, 'dist-types', file + '.d.ts');
      mkdirSync(dirname(types), {recursive: true});
      writeFileSync(types, 'export {};\n');
    }
  }
  // Public side-effect stylesheets also have no JavaScript default export.
  for (const [key, entry] of Object.entries(manifest.exports ?? {})) {
    if (!key.endsWith('.css') || typeof entry !== 'string') continue;
    const types = './dist-types/' + key.slice(2) + '.d.ts';
    mkdirSync(dirname(join(dir, types)), {recursive: true});
    writeFileSync(join(dir, types), 'export {};\n');
    manifest.exports[key] = {types, default: entry};
  }
  if (name === 'cli') chmodSync(join(dir, 'bin/syntrofic.mjs'), 0o755);
  assert(!JSON.stringify(manifest).includes('workspace:'), `Unresolved dependency in ${name}`);
  writeJson(join(dir, 'package.json'), manifest);
}

// The Core build embeds d3-scale and its transitive runtime dependencies.
function copyNotices(dir, name, from, seen = new Set()) {
  if (seen.has(name)) return;
  seen.add(name);
  const entry = createRequire(join(from, 'package.json')).resolve(name);
  const pkg = dirname(dirname(realpathSync(entry)));
  const manifest = readJson(join(pkg, 'package.json'));
  assert.equal(manifest.name, name);
  copyFileSync(join(pkg, 'LICENSE'), join(dir, 'LICENSES', `${name}-${manifest.version}.txt`));
  for (const dep of Object.keys(manifest.dependencies ?? {})) copyNotices(dir, dep, pkg, seen);
}

// d3-scale is bundled into Core. Its public chart types also need to resolve
// when Vue is the only dependency supplied by the application.
function copyChartTypes(dir) {
  const internal = join(dir, 'core/dist-types/internal');
  const source = join(internal, 'chartScales.d.ts');
  writeFileSync(source, read(source).replace(/(['"])d3-scale\1/g, "'./d3-scale'"));
  let from = join(core, 'package.json');
  for (const name of ['d3-scale', 'd3-time']) {
    from = createRequire(from).resolve(`@types/${name}/package.json`);
    const types = read(join(dirname(from), 'index.d.ts')).replace(/(['"])d3-time\1/g, "'./d3-time'");
    writeFileSync(join(internal, `${name}.d.ts`), types);
    copyFileSync(join(dirname(from), 'LICENSE'), join(dir, 'LICENSES', `types-${name}.txt`));
  }
}

function stage(temp) {
  const dir = join(temp, folder);
  emitTypes(temp);
  for (const name of modules) stageModule(temp, name);
  for (const path of ['LICENSE', 'LICENSES', 'ACKNOWLEDGEMENTS.md', 'docs/templates.md', 'docs/15-github-release.md', 'docs/17-compatibility.md']) {
    cpSync(join(root, path), join(dir, path), {recursive: true});
  }
  copyNotices(dir, 'd3-scale', core);
  copyChartTypes(dir);
  const vue = join(root, 'node_modules/vue');
  const runtime = 'vue.runtime.esm-browser.prod.js';
  copyFileSync(join(vue, 'dist', runtime), join(dir, runtime));
  copyFileSync(join(vue, 'LICENSE'), join(dir, 'LICENSES/Vue-MIT.txt'));
  copyFileSync(new URL('github-browser.html', import.meta.url), join(dir, 'browser.html'));
  copyFileSync(new URL('github-link.mjs', import.meta.url), join(dir, 'link.mjs'));
  writeJson(join(dir, 'release.json'), {
    version, modules, browserVue: readJson(join(vue, 'package.json')).version,
    richtext: info('richtext').dependencies, vega: info('vega').peerDependencies,
  });
  writeFileSync(join(dir, 'README.md'), `# Astryx Vue 3 ${tag}

Serve this directory over HTTP and open browser.html for a working example with local Vue, CSS and fonts.

For an existing Vue 3.5 project, extract into vendor/ and run \`node vendor/astryx-vue3/link.mjs\`
from the project root after dependency installation. This creates local links under
node_modules for all @syntrofic imports and the syntrofic CLI. Rerun after reinstalling dependencies.
Add --astryx to expose the same Vue modules through @astryxdesign/* and the astryx command.
For existing React JSX and hooks, use the separate astryx-react archive from this release.
No registry access or package.json changes are needed. Keep this directory in place.

\`\`\`js
import {Button, Theme} from '@syntrofic/core';
import {neutralTheme} from '@syntrofic/theme-neutral/built';
import '@syntrofic/core/reset.css';
import '@syntrofic/core/styles.css';
import '@syntrofic/theme-neutral/fonts.css';
import '@syntrofic/theme-neutral/theme.css';
\`\`\`

Core can also be imported directly from ./core/dist/index.js without links.
Use your app's Vue runtime to avoid loading two copies of Vue.
Rich Text and Vega require their external libraries listed in release.json.
For integration steps and known limitations, see docs/15-github-release.md and docs/17-compatibility.md.
For usage details, run \`node vendor/astryx-vue3/cli/bin/syntrofic.mjs --help\`.
See LICENSE, LICENSES/, ACKNOWLEDGEMENTS.md and theme-*/fonts/ for license notices.
`);
}

mkdirSync(output, {recursive: true});
const temp = mkdtempSync(join(output, '.build-'));
try {
  stage(temp);
  const paths = readdirSync(join(temp, folder), {recursive: true, withFileTypes: true})
    .filter(item => item.isFile())
    .map(item => relative(temp, join(item.parentPath, item.name))).sort();
  const file = join(temp, archive);
  await create({file, cwd: temp, gzip: true, portable: true, noMtime: true, strict: true}, paths);
  const checksum = `${sha256(file)}  ${archive}\n`;
  renameSync(file, join(output, archive));
  writeFileSync(join(output, 'SHA256SUMS'), checksum);
  console.log(`${paths.length} files in ${output}\n${checksum}`);
} finally {
  rmSync(temp, {recursive: true, force: true});
}
