#!/usr/bin/env node
// This file ships as link.mjs inside the standalone React archive. It must not
// depend on workspace code, the package registry, or the Vue release.
import assert from 'node:assert/strict';
import {
  lstatSync, mkdirSync, readFileSync, realpathSync, rmdirSync, symlinkSync, unlinkSync, writeFileSync,
} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';

const {values: {check, help}} = parseArgs({options: {
  check: {type: 'boolean'},
  help: {type: 'boolean', short: 'h'},
}});
if (help) {
  console.log('Usage: node .astryx-vendor/astryx-react/link.mjs [--check]\n' +
    'Link the 14 @astryxdesign packages and the astryx and cli commands in this React app.\n' +
    'Run with --check to verify the links and resolved entry points without writing anything.');
  process.exit(0);
}

const names = ['core', 'lab', 'charts', 'richtext', 'vega', 'cli', 'build',
  'theme-butter', 'theme-chocolate', 'theme-gothic', 'theme-matcha',
  'theme-neutral', 'theme-stone', 'theme-y2k'];
const commands = ['astryx', 'cli'];
const windows = process.platform === 'win32';
const project = realpathSync(process.cwd());
const vendor = realpathSync(dirname(fileURLToPath(import.meta.url)));
const packages = join(vendor, 'node_modules/@astryxdesign');
const deps = join(project, 'node_modules');
const scope = join(deps, '@astryxdesign');
const bin = join(deps, '.bin');
const stat = path => lstatSync(path, {throwIfNoEntry: false});
const inside = (root, file) => {
  const path = relative(root, file);
  return path !== '' && !isAbsolute(path) && path.split(sep)[0] !== '..';
};
assert(stat(join(project, 'package.json'))?.isFile(), 'Run link.mjs from the React app root');
// Node resolves peers from each real package directory, even when imported
// through a symlink. The app's node_modules must be an ancestor lookup.
assert(inside(project, vendor), 'Extract the React archive inside this project, e.g. .astryx-vendor/astryx-react');
assert(stat(packages)?.isDirectory(), 'Missing React archive packages directory');

const pending = [];
for (const path of [deps, scope, bin]) {
  const entry = stat(path);
  if (entry) assert(entry.isDirectory(), 'Expected a directory at ' + path);
  else {
    assert(!check, 'Missing directory: ' + path);
    pending.push(() => { mkdirSync(path); return () => rmdirSync(path); });
  }
}

function isLinked(path, target) {
  if (!stat(path)?.isSymbolicLink()) return false;
  try {
    return realpathSync(path) === realpathSync(target);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ELOOP') return false;
    throw error;
  }
}

function planLink(path, target, type) {
  if (stat(path)) {
    assert(isLinked(path, target), 'Refusing to overwrite ' + path);
    return;
  }
  assert(!check, 'Missing link: ' + path);
  pending.push(() => {
    symlinkSync(windows ? target : relative(dirname(path), target), path, type);
    return () => unlinkSync(path);
  });
}

function planCommand(name, cli, file) {
  assert(typeof file === 'string' && /^\.?\/?[a-zA-Z0-9_./-]+$/.test(file), 'Invalid CLI entry: ' + name);
  const target = resolve(cli, file);
  assert(inside(cli, target) && stat(target)?.isFile() && inside(cli, realpathSync(target)),
    'Missing or invalid CLI file: ' + file);
  if (!windows) {
    assert(stat(target).mode & 0o111, 'CLI file is not executable: ' + file);
    planLink(join(bin, name), target, 'file');
    return;
  }
  const path = join(bin, name + '.cmd');
  const shim = '@echo off\r\nnode "%~dp0..\\@astryxdesign\\cli\\' + relative(cli, target) + '" %*\r\n';
  if (stat(path)) {
    assert(stat(path).isFile() && readFileSync(path, 'utf8') === shim, 'Refusing to overwrite ' + path);
    return;
  }
  assert(!check, 'Missing command: ' + path);
  pending.push(() => {
    writeFileSync(path, shim, {flag: 'wx'});
    return () => unlinkSync(path);
  });
}

const modules = new Map();
for (const name of names) {
  const target = join(packages, name);
  const id = '@astryxdesign/' + name;
  assert(stat(target)?.isDirectory(), 'Missing archive package: ' + name);
  const info = JSON.parse(readFileSync(join(target, 'package.json'), 'utf8'));
  assert.equal(info.name, id, 'Unexpected package at ' + target);
  modules.set(id, target);
  planLink(join(scope, name), target, windows ? 'junction' : 'dir');
  if (name === 'cli') {
    for (const command of commands) planCommand(command, target, info.bin?.[command]);
  }
}

// Resolving is enough. Importing the packages would execute their code and
// require all optional integrations to be installed, even for --check.
function verifyResolution() {
  const app = createRequire(join(project, 'package.json'));
  for (const [id, target] of modules) {
    // Check host CJS resolution as well as ESM from inside the archive, so a
    // stale intermediate node_modules cannot redirect either into an old build.
    for (const path of [app.resolve(id), fileURLToPath(import.meta.resolve(id))]) {
      assert(inside(target, realpathSync(path)), id + ' resolves outside this archive: ' + path);
    }
  }
}

// Validate every package, destination and command before making any changes.
// If a new conflict appears between preflight and creation, undo our own work.
const undo = [];
try {
  for (const apply of pending) undo.push(apply());
  verifyResolution();
} catch (error) {
  for (const remove of undo.reverse()) {
    try { remove(); } catch { /* Preserve the original error. */ }
  }
  throw error;
}
console.log('Astryx React: ' + names.length + ' local packages and both CLI commands ' +
  (check ? 'verified.' : 'linked and verified.'));
