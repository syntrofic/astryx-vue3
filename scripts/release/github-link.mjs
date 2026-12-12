#!/usr/bin/env node
// Copied into the release as link.mjs. No package manager or network required.
import assert from 'node:assert/strict';
import {
  lstatSync, mkdirSync, readFileSync, realpathSync, rmdirSync, symlinkSync, unlinkSync, writeFileSync,
} from 'node:fs';
import {dirname, join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';

const {values} = parseArgs({options: {
  astryx: {type: 'boolean'},
  help: {type: 'boolean', short: 'h'},
}});
if (values.help) {
  console.log('Usage: node vendor/astryx-vue3/link.mjs [--astryx]\n' +
    'Link @syntrofic/* and the syntrofic CLI in this Vue app.\n' +
    'With --astryx, also link @astryxdesign/* and the astryx command to the same Vue release.');
  process.exit(0);
}

const vendor = dirname(fileURLToPath(import.meta.url));
const project = process.cwd();
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const stat = path => lstatSync(path, {throwIfNoEntry: false});
const windows = process.platform === 'win32';
const {modules, version} = read(join(vendor, 'release.json'));
assert(stat(join(project, 'package.json'))?.isFile(), 'Run link.mjs from the Vue app root');
const deps = join(project, 'node_modules');
const scopes = [join(deps, '@syntrofic')];
if (values.astryx) scopes.push(join(deps, '@astryxdesign'));
const bin = join(deps, '.bin');

// Check both namespaces and every command before making any change. Reject
// redirected parent directories too, so links never land in another install.
const pending = [];
for (const dir of [deps, ...scopes, bin]) {
  const existing = stat(dir);
  if (!existing) pending.push(() => { mkdirSync(dir); return () => rmdirSync(dir); });
  else assert(existing.isDirectory(), `Expected a directory at ${dir}`);
}

function alreadyLinked(path, target, item) {
  if (!item.isSymbolicLink()) return false;
  try {
    return realpathSync(path) === realpathSync(target);
  } catch (error) {
    // An unrelated dangling link also occupies its name.
    if (error.code === 'ENOENT' || error.code === 'ELOOP') return false;
    throw error;
  }
}
function plan(path, target, type) {
  const item = stat(path);
  if (item) {
    assert(alreadyLinked(path, target, item), `Refusing to overwrite ${path}`);
    return;
  }
  const to = windows ? target : relative(dirname(path), target);
  pending.push(() => {
    symlinkSync(to, path, type);
    return () => unlinkSync(path);
  });
}
assert(Array.isArray(modules) && modules.includes('cli') && new Set(modules).size === modules.length,
  'Invalid module list');
for (const name of modules) {
  assert(typeof name === 'string' && /^[a-z0-9-]+$/.test(name), 'Invalid module directory');
  const target = join(vendor, name);
  assert(stat(target)?.isDirectory(), `Missing release module: ${name}`);
  const info = read(join(target, 'package.json'));
  assert.equal(info.name, `@syntrofic/${name}`);
  assert.equal(info.version, version);
  for (const scope of scopes) plan(join(scope, name), target, windows ? 'junction' : 'dir');
}

const cli = join(vendor, 'cli/bin/syntrofic.mjs');
assert(stat(cli)?.isFile(), 'Missing release CLI');
for (const name of values.astryx ? ['syntrofic', 'astryx'] : ['syntrofic']) {
  if (windows) {
    const path = join(bin, name + '.cmd');
    const shim = '@echo off\r\nnode "%~dp0..\\@syntrofic\\cli\\bin\\syntrofic.mjs" %*\r\n';
    if (!stat(path)) pending.push(() => {
      writeFileSync(path, shim, {flag: 'wx'});
      return () => unlinkSync(path);
    });
    else assert(stat(path).isFile() && readFileSync(path, 'utf8') === shim, `Refusing to overwrite ${path}`);
  } else {
    plan(join(bin, name), cli, 'file');
  }
}

const undo = [];
try {
  for (const apply of pending) undo.push(apply());
} catch (error) {
  for (const remove of undo.reverse()) {
    try { remove(); } catch { /* Preserve the original installation error. */ }
  }
  throw error;
}
console.log(`Astryx Vue 3 v${version}: ${modules.length} local modules and syntrofic CLI ready.` +
  (values.astryx ? ' @astryxdesign aliases and astryx CLI enabled.' : ''));
