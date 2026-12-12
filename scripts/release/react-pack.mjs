#!/usr/bin/env node
// A second, isolated distribution for existing React apps. Never substitute a
// Vue component for an upstream React value. All code comes from the pinned
// GitHub checkout's own release build, including generated files and the CLI.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {
  chmodSync, copyFileSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync,
  readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename, dirname, join, relative, resolve} from 'node:path';

const upstream = realpathSync(process.argv[2]);
const ref = '3141e144832bf0e10a9ab9ffceb3b5e2dac395d1';
const git = (...args) => execFileSync('git', ['-C', upstream, ...args], {encoding: 'utf8'}).trim();
assert.equal(git('rev-parse', 'HEAD'), ref);
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const release = json('packages/core/package.json').version;
const output = resolve('dist/github');
const filename = 'astryx-react-v' + release + '.tar.gz';
mkdirSync(output, {recursive: true});
const work = mkdtempSync(join(tmpdir(), 'astryx-react-pack-'));
const root = join(work, 'astryx-react');
const directories = ['core', 'lab', 'charts', 'richtext', 'vega', 'build',
  ...['neutral', 'butter', 'chocolate', 'gothic', 'matcha', 'stone', 'y2k'].map(slug => 'themes/' + slug), 'cli'];

// Retain pnpm's actual, locked dependency graph, including multiple versions
// of a library. Every link is relative to the extracted tree. Never include
// dev dependencies or a private copy of the host renderer and its peers.
const vendored = new Map();
const external = /^(?:@astryxdesign\/|react$|react-dom$|@stylexjs\/stylex$|lexical$|@lexical\/|vega(?:-lite|-util)?$)/;
function dependency(source, name) {
  for (let dir = source; dir.startsWith(upstream + '/') || dir === upstream; dir = dirname(dir)) {
    const path = join(dir, 'node_modules', name);
    if (existsSync(join(path, 'package.json'))) {
      const target = realpathSync(path);
      assert(target.startsWith(upstream + '/'), 'Dependency resolves outside the workspace ' + name);
      return target;
    }
  }
}
function copyRuntime(source, dest, pkg, top = false) {
  const dependencies = {...pkg.dependencies, ...pkg.optionalDependencies};
  if (!top) {
    for (const name of Object.keys(pkg.peerDependencies ?? {})) {
      if (!pkg.peerDependenciesMeta?.[name]?.optional) dependencies[name] ??= pkg.peerDependencies[name];
    }
  }
  for (const name of Object.keys(dependencies).sort()) {
    if (external.test(name)) continue;
    // The Vite plugin loads the native Lightning CSS binding. A Linux-only
    // binding from the build runner cannot be shipped as a portable dependency.
    if (pkg.name === '@astryxdesign/build' && name === 'lightningcss') continue;
    const resolved = dependency(source, name);
    if (!resolved && name in (pkg.optionalDependencies ?? {})) continue;
    assert(resolved, 'Missing dependency ' + pkg.name + ' → ' + name);
    if (!vendored.has(resolved)) {
      const {name: id, version, license} = json(join(resolved, 'package.json'));
      const key = createHash('sha256').update(relative(upstream, resolved)).digest('hex').slice(0, 16);
      const folder = join(root, 'runtime', key, id);
      assert(!existsSync(folder));
      vendored.set(resolved, {name: id, version, license, path: relative(root, folder)});
      cpSync(resolved, folder, {recursive: true, filter: file => {
        if (basename(file) === 'node_modules') return false;
        assert(!lstatSync(file).isSymbolicLink(), 'Unexpected link inside ' + file);
        return true;
      }});
      copyRuntime(resolved, folder, json(join(folder, 'package.json')));
    }
    const link = join(dest, 'node_modules', name);
    mkdirSync(dirname(link), {recursive: true});
    symlinkSync(relative(dirname(link), join(root, vendored.get(resolved).path)), link, 'dir');
  }
}
try {
  const modules = [];
  for (const dir of directories) {
    const source = join(upstream, 'packages', dir);
    const {name, version} = json(join(source, 'package.json'));
    const slug = name.slice('@astryxdesign/'.length);
    // Vite and Babel classify library CSS by physical path after resolving
    // symlinks. Preserve the path segment used by their default classifiers.
    const pkgdir = join(root, 'node_modules/@astryxdesign', slug);
    const archive = join(work, slug + '.tgz');
    // The CLI prepack task creates its docs, command manifest and API files.
    // Other packages have already run their prepack builds under pnpm build.
    execFileSync('pnpm', [...(dir === 'cli' ? [] : ['--config.ignore-scripts=true']),
      'pack', '--out', archive], {cwd: source, stdio: ['ignore', 'ignore', 'inherit']});
    mkdirSync(pkgdir, {recursive: true});
    execFileSync('tar', ['-xzf', archive, '--strip-components=1', '-C', pkgdir]);
    const pkg = json(join(pkgdir, 'package.json'));
    assert.equal(pkg.name, name);
    assert.equal(pkg.version, version);
    assert.equal(pkg.license, 'MIT');
    if (dir === 'cli') chmodSync(join(pkgdir, pkg.bin.astryx), 0o755);
    // Published Lab and Charts declarations refer to types provided only by
    // the source checkout's devDependencies. Preserve their locked type graph
    // with the package that uses them, including @types/d3-time and d3-path.
    const types = dir === 'lab' || dir === 'charts'
      ? Object.fromEntries(['@types/d3-scale', '@types/d3-shape'].map(id => {
        assert(pkg.devDependencies?.[id], 'Missing declaration dependency ' + id);
        return [id, pkg.devDependencies[id]];
      })) : {};
    copyRuntime(source, pkgdir, {...pkg, dependencies: {...pkg.dependencies, ...types}}, true);
    modules.push({
      name, version, path: relative(root, pkgdir), peers: pkg.peerDependencies ?? {},
      ...(dir === 'build' ? {platformDependencies: {lightningcss: pkg.dependencies.lightningcss}} : {}),
    });
    console.log(name, version);
  }
  copyFileSync(join(upstream, 'LICENSE'), join(root, 'LICENSE'));
  copyFileSync('scripts/release/react-link.mjs', join(root, 'link.mjs'));
  writeFileSync(join(root, 'release.json'), JSON.stringify({
    release, upstream: 'https://github.com/meta/astryx', ref, modules,
    runtime: [...vendored.values()],
  }, null, 2) + '\n');
  writeFileSync(join(root, 'README.md'), [
    '# Astryx for React', '', 'Independent distribution built from https://github.com/meta/astryx/tree/' + ref,
    'Keep existing host peers listed in release.json. Extract under .astryx-vendor/ inside your React project.',
    'Run `node .astryx-vendor/astryx-react/link.mjs` and then `node .astryx-vendor/astryx-react/link.mjs --check` from the app root.',
    'For Astryx source builds, keep the build peers and install the host platform version of lightningcss listed in release.json.',
    'Existing installations are protected. Use a clean dependency directory without @astryxdesign packages.',
    'See LICENSE for Astryx and the bundled runtime directories for third-party notices.', '',
  ].join('\n'));
  execFileSync('tar', ['--sort=name', '--mtime=@' + git('show', '-s', '--format=%ct', 'HEAD'),
    '--owner=0', '--group=0', '--numeric-owner', '-czf', join(output, filename), '-C', work, 'astryx-react']);
  const hash = createHash('sha256').update(readFileSync(join(output, filename))).digest('hex');
  writeFileSync(join(output, 'REACT-SHA256SUMS'), hash + '  ' + filename + '\n');
  console.log(hash, filename, vendored.size, 'runtime dependencies');
} finally {
  rmSync(work, {recursive: true, force: true});
}
