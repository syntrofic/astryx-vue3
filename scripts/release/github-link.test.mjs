// @vitest-environment node
import {afterEach, expect, it} from 'vitest';
import {spawnSync} from 'node:child_process';
import {
  copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync,
  rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {modules, version, writeJson} from './github-shared.mjs';

const temporary = [];
afterEach(() => {
  for (const path of temporary.splice(0)) rmSync(path, {recursive: true, force: true});
});

function fixture() {
  const app = mkdtempSync(join(tmpdir(), 'astryx link '));
  temporary.push(app);
  const vendor = join(app, 'vendor', 'astryx-vue3');
  const deps = join(app, 'node_modules');
  mkdirSync(vendor, {recursive: true});
  writeJson(join(app, 'package.json'), {name: 'app', private: true});
  writeJson(join(vendor, 'release.json'), {modules, version});
  copyFileSync(new URL('./github-link.mjs', import.meta.url), join(vendor, 'link.mjs'));
  for (const name of modules) {
    const dir = join(vendor, name);
    mkdirSync(dir);
    writeJson(join(dir, 'package.json'), {
      name: '@syntrofic/' + name, version,
      exports: {'.': './index.mjs', './astryx.css': './styles.css'},
    });
    writeFileSync(join(dir, 'index.mjs'), 'export const singleton = {};');
    writeFileSync(join(dir, 'styles.css'), '.astryx-button {}');
  }
  mkdirSync(join(vendor, 'cli/bin'));
  writeFileSync(join(vendor, 'cli/bin/syntrofic.mjs'), '#!/usr/bin/env node\nconsole.log("ok");\n', {mode: 0o755});
  const run = (...args) => spawnSync(process.execPath, args, {cwd: app, encoding: 'utf8'});
  const link = (...args) => run(join(vendor, 'link.mjs'), ...args);
  return {app, deps, vendor, run, link};
}

it('adds aliases to the original install without duplicate module instances or changing the manifest', () => {
  const {app, deps, vendor, run, link} = fixture();
  const manifest = readFileSync(join(app, 'package.json'), 'utf8');
  expect(link().status).toBe(0);
  expect(existsSync(join(deps, '@astryxdesign'))).toBe(false);
  for (const args of [['--astryx'], ['--astryx'], []]) expect(link(...args).status).toBe(0);
  for (const name of modules) {
    for (const scope of ['@syntrofic', '@astryxdesign']) {
      expect(realpathSync(join(deps, scope, name))).toBe(realpathSync(join(vendor, name)));
    }
  }
  const result = run('--input-type=module', '-e', `
    import assert from 'node:assert/strict';
    for (const name of ${JSON.stringify(modules)}) {
      assert.equal(await import('@astryxdesign/' + name), await import('@syntrofic/' + name));
    }
    assert.equal(import.meta.resolve('@astryxdesign/core/astryx.css'), import.meta.resolve('@syntrofic/core/astryx.css'));
  `);
  expect(result.status, result.stderr).toBe(0);
  expect(readFileSync(join(app, 'package.json'), 'utf8')).toBe(manifest);
});

it('checks the last alias and command before writing any module', () => {
  const {deps, link} = fixture();
  const scope = join(deps, '@astryxdesign');
  mkdirSync(scope, {recursive: true});
  const existing = join(scope, modules.at(-1));
  writeFileSync(existing, 'installed');
  expect(link('--astryx').stderr).toContain('Refusing to overwrite');
  expect(readFileSync(existing, 'utf8')).toBe('installed');
  expect(existsSync(join(deps, '@syntrofic'))).toBe(false);
  rmSync(existing);
  mkdirSync(join(deps, '.bin'));
  const command = join(deps, '.bin', process.platform === 'win32' ? 'astryx.cmd' : 'astryx');
  writeFileSync(command, 'installed');
  expect(link('--astryx').stderr).toContain('Refusing to overwrite');
  expect(readFileSync(command, 'utf8')).toBe('installed');
  expect(existsSync(join(scope, 'core'))).toBe(false);
  expect(existsSync(join(deps, '@syntrofic'))).toBe(false);
  expect(link().status).toBe(0);
});

it('rejects unrelated links, including a missing target, and never follows a redirected scope', () => {
  const {app, deps, link} = fixture();
  const scope = join(deps, '@astryxdesign');
  mkdirSync(scope, {recursive: true});
  const other = join(app, 'another-install');
  mkdirSync(other);
  const core = join(scope, 'core');
  symlinkSync(other, core, 'junction');
  expect(link('--astryx').stderr).toContain('Refusing to overwrite');
  expect(realpathSync(core)).toBe(realpathSync(other));
  rmSync(other, {recursive: true});
  expect(link('--astryx').stderr).toContain('Refusing to overwrite');
  expect(lstatSync(core).isSymbolicLink()).toBe(true);
  rmSync(scope, {recursive: true});
  mkdirSync(other);
  symlinkSync(other, scope, 'junction');
  expect(link('--astryx').stderr).toContain('Expected a directory');
  expect(existsSync(join(other, 'core'))).toBe(false);
});

it('handles help and rejects misspelled flags without modifying the app', () => {
  const {deps, link} = fixture();
  expect(link('--help').stdout).toContain('--astryx');
  expect(link('--astrxy').status).not.toBe(0);
  expect(existsSync(deps)).toBe(false);
});
