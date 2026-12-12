#!/usr/bin/env node
// Copied into the release as link.mjs. No package manager or network required.
import assert from 'node:assert/strict';
import {lstatSync, mkdirSync, readFileSync, realpathSync, symlinkSync, writeFileSync} from 'node:fs';
import {dirname, join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const vendor = dirname(fileURLToPath(import.meta.url));
const project = process.cwd();
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const stat = path => lstatSync(path, {throwIfNoEntry: false});
const windows = process.platform === 'win32';
const {modules, version} = read(join(vendor, 'release.json'));
assert(stat(join(project, 'package.json'))?.isFile(), 'Run link.mjs from the Vue app root');
const deps = join(project, 'node_modules');
const scope = join(deps, '@syntrofic');
const bin = join(deps, '.bin');
for (const dir of [deps, scope, bin]) {
  if (!stat(dir)) mkdirSync(dir);
  assert(stat(dir).isDirectory(), `Expected a directory at ${dir}`);
}

// Check every target before making any link. An existing installation is never replaced.
const pending = [];
function plan(path, target, type) {
  const item = stat(path);
  if (item) {
    assert(item.isSymbolicLink() && realpathSync(path) === realpathSync(target), `Refusing to overwrite ${path}`);
  } else {
    const to = windows ? target : relative(dirname(path), target);
    pending.push(() => symlinkSync(to, path, type));
  }
}
for (const name of modules) {
  assert(/^[a-z0-9-]+$/.test(name), 'Invalid module directory');
  const target = join(vendor, name);
  const info = read(join(target, 'package.json'));
  assert.equal(info.name, `@syntrofic/${name}`);
  assert.equal(info.version, version);
  plan(join(scope, name), target, windows ? 'junction' : 'dir');
}
if (windows) {
  const path = join(bin, 'syntrofic.cmd');
  const shim = '@echo off\r\nnode "%~dp0..\\@syntrofic\\cli\\bin\\syntrofic.mjs" %*\r\n';
  if (!stat(path)) pending.push(() => writeFileSync(path, shim, {flag: 'wx'}));
  else assert(stat(path).isFile() && readFileSync(path, 'utf8') === shim, `Refusing to overwrite ${path}`);
} else {
  plan(join(bin, 'syntrofic'), join(vendor, 'cli/bin/syntrofic.mjs'), 'file');
}
for (const apply of pending) apply();
console.log(`Astryx Vue 3 v${version}: ${modules.length} local modules and syntrofic CLI ready.`);
