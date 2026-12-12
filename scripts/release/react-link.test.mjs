// @vitest-environment node
import {afterEach, expect, it} from 'vitest';
import {spawnSync} from 'node:child_process';
import {
  copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync,
  rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {modules as vueModules, writeJson} from './github-shared.mjs';

const modules = [...vueModules, 'build'];
const windows = process.platform === 'win32';
const temporary = [];
afterEach(() => {
  for (const path of temporary.splice(0)) rmSync(path, {recursive: true, force: true});
});

function fixture() {
  const app = mkdtempSync(join(tmpdir(), 'astryx react '));
  temporary.push(app);
  const vendor = join(app, '.astryx-vendor', 'astryx-react');
  const packages = join(vendor, 'node_modules/@astryxdesign');
  const deps = join(app, 'node_modules');
  const scope = join(deps, '@astryxdesign');
  const command = name => join(deps, '.bin', name + (windows ? '.cmd' : ''));
  const bin = './clients/cli/bin/astryx.mjs';
  const script = join(vendor, 'link.mjs');
  mkdirSync(packages, {recursive: true});
  writeJson(join(app, 'package.json'), {name: 'app', private: true});
  copyFileSync(new URL('./react-link.mjs', import.meta.url), script);
  for (const name of modules) {
    const dir = join(packages, name);
    mkdirSync(dir);
    const cli = name === 'cli';
    writeJson(join(dir, 'package.json'), {
      name: '@astryxdesign/' + name,
      version: name === 'lab' ? '0.1.9' : '0.7.23',
      exports: {'.': cli ? bin : {import: './index.mjs', require: './index.cjs'}},
      bin: cli ? {astryx: bin, cli: bin} : undefined,
    });
    if (cli) {
      mkdirSync(join(dir, 'clients/cli/bin'), {recursive: true});
      writeFileSync(join(dir, bin), '#!/usr/bin/env node\nconsole.log("React CLI")\n', {mode: 0o755});
    } else {
      writeFileSync(join(dir, 'index.mjs'), 'export {default} from "react";\n');
      writeFileSync(join(dir, 'index.cjs'), 'module.exports = require("react");\n');
    }
  }
  const run = (...args) => spawnSync(process.execPath, args, {cwd: app, encoding: 'utf8'});
  const link = (...args) => run(script, ...args);
  return {app, packages, scope, deps, command, run, link, vendor};
}

it('checks read-only, links 14 packages, uses the app React peer and keeps both command names', () => {
  const {app, packages, deps, scope, command, run, link} = fixture();
  const manifest = readFileSync(join(app, 'package.json'), 'utf8');
  expect(link('--check').status).not.toBe(0);
  expect(existsSync(deps)).toBe(false);
  mkdirSync(join(deps, 'react'), {recursive: true});
  writeFileSync(join(deps, 'react/index.js'), 'module.exports = {host: true};\n');
  for (const args of [[], [], ['--check']]) {
    const result = link(...args);
    expect(result.status, result.stderr).toBe(0);
  }
  for (const name of modules) {
    expect(realpathSync(join(scope, name))).toBe(realpathSync(join(packages, name)));
  }
  expect(existsSync(join(deps, '@syntrofic'))).toBe(false);
  expect(readFileSync(join(app, 'package.json'), 'utf8')).toBe(manifest);
  const peer = run('--input-type=module', '-e', `
    import assert from 'node:assert/strict';
    import react from 'react';
    import core from '@astryxdesign/core';
    import lab from '@astryxdesign/lab';
    assert.equal(react, core);
    assert.equal(react, lab);
  `);
  expect(peer.status, peer.stderr).toBe(0);
  for (const name of ['astryx', 'cli']) {
    const result = spawnSync(command(name), [], {cwd: app, encoding: 'utf8', shell: windows});
    expect(result.stdout?.trim(), result.stderr).toBe('React CLI');
  }
  rmSync(join(scope, 'lab'));
  expect(link('--check').stderr).toContain('Missing link');
  expect(existsSync(join(scope, 'lab'))).toBe(false);
}, 30000);

it('preflights existing installs and both commands before creating any link', () => {
  const {scope, deps, command, link} = fixture();
  const installed = join(scope, 'theme-y2k');
  mkdirSync(installed, {recursive: true});
  writeFileSync(join(installed, 'keep'), 'already installed');
  expect(link().stderr).toContain('Refusing to overwrite');
  expect(readFileSync(join(installed, 'keep'), 'utf8')).toBe('already installed');
  expect(existsSync(join(scope, 'core'))).toBe(false);
  rmSync(installed, {recursive: true});
  mkdirSync(join(deps, '.bin'));
  writeFileSync(command('cli'), 'another CLI');
  expect(link().stderr).toContain('Refusing to overwrite');
  expect(readFileSync(command('cli'), 'utf8')).toBe('another CLI');
  expect(existsSync(command('astryx'))).toBe(false);
  expect(existsSync(join(scope, 'core'))).toBe(false);
}, 15000);

it('rejects redirected directories and dangling dependency links', () => {
  const {scope, app, deps, link} = fixture();
  mkdirSync(deps);
  symlinkSync(app, scope, windows ? 'junction' : 'dir');
  expect(link().stderr).toContain('Expected a directory');
  expect(existsSync(join(app, 'core'))).toBe(false);
  if (!windows) {
    rmSync(scope);
    mkdirSync(scope);
    symlinkSync('missing', join(scope, 'lab'));
    expect(link().stderr).toContain('Refusing to overwrite');
    expect(lstatSync(join(scope, 'lab')).isSymbolicLink()).toBe(true);
  }
}, 15000);

it('rejects a shadowed module and rolls back after a failed resolution', () => {
  const {packages, vendor, deps, link} = fixture();
  const stale = join(vendor, 'stale');
  mkdirSync(stale);
  writeFileSync(join(stale, 'index.js'), 'throw Error("must not execute")');
  symlinkSync(stale, join(packages, 'core/redirect'), windows ? 'junction' : 'dir');
  writeJson(join(packages, 'core/package.json'), {name: '@astryxdesign/core', exports: './redirect/index.js'});
  expect(link().stderr).toContain('resolves outside this archive');
  expect(existsSync(deps)).toBe(false);
  expect(existsSync(stale)).toBe(true);
}, 15000);

it('requires the archive inside the host app and rejects an out-of-package CLI path', () => {
  const {app, vendor, packages, deps, link} = fixture();
  const other = join(app, 'other');
  mkdirSync(other);
  writeJson(join(other, 'package.json'), {});
  const result = spawnSync(process.execPath, [join(vendor, 'link.mjs')], {cwd: other, encoding: 'utf8'});
  expect(result.stderr).toContain('inside this project');
  writeJson(join(packages, 'cli/package.json'), {name: '@astryxdesign/cli', bin: {astryx: '../../link.mjs'}});
  expect(link().stderr).toContain('invalid CLI file');
  expect(existsSync(deps)).toBe(false);
}, 15000);
