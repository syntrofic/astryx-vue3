// The `syntrofic` command: its tree, its one run prefix, its parser's
// refusals against the pinned Astryx 0.7.17 editor's, the routes to the
// ports other modules own, and the locks every editor command takes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {both, oracleAvailable, oracleProject, refusal, repo, runLocal, vueProject} from './theme-editor-cli-harness.mjs';
import {THEME_EDITOR_PREFIX, oracleToSyntrofic, syntroficEditorCommands} from '../theme-editor-command.mjs';
import {themeEditorSetLine} from '../theme-editor-compile.mjs';
import {EDITOR_PREFIX} from '../theme-editor-contrast-tables.mjs';
import {themeLockName, themeLockPath} from '../sync-theme-editor.mjs';

const skip = !oracleAvailable && 'the pinned @astryxdesign/cli 0.7.17 is not installed in .reference';

test('the root package runs syntrofic from scripts/syntrofic.mjs', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(repo, 'package.json'), 'utf8'));
  assert.deepEqual(pkg.bin, {syntrofic: './scripts/syntrofic.mjs'});
  const bin = path.join(repo, 'scripts/syntrofic.mjs');
  assert.match(fs.readFileSync(bin, 'utf8'), /^#!\/usr\/bin\/env node\n/);
  assert.ok(fs.statSync(bin).mode & 0o111, 'executable');
});

test('every printed editor command starts with the one prefix', () => {
  assert.equal(THEME_EDITOR_PREFIX, 'syntrofic theme editor');
  assert.equal(EDITOR_PREFIX, THEME_EDITOR_PREFIX);
  assert.equal(themeEditorSetLine('t', 'accent', '#123456'), "syntrofic theme editor set t accent '#123456'");
  assert.equal(syntroficEditorCommands('npx @astryxdesign/cli@0.7.17 experimental theme editor show t; astryx experimental theme editor how x'),
    'syntrofic theme editor show t; syntrofic theme editor how x');
  assert.equal(oracleToSyntrofic('npx @astryxdesign/cli@0.7.17 theme add t: …; npx @astryxdesign/cli@0.7.17 theme use t makes it'),
    'syntrofic theme editor sync t --register: …; syntrofic theme editor sync t --register --default makes it');
  // No script prints the pinned CLI's run prefix any more; only the
  // oracle generators and the substitution itself name it.
  const printers = fs.readdirSync(path.join(repo, 'scripts'))
    .filter(n => n.endsWith('.mjs') && !/^theme-editor-oracle-|^theme-editor-command\.mjs$/.test(n))
    .filter(n => fs.readFileSync(path.join(repo, 'scripts', n), 'utf8').split('\n')
      .some(line => !/^\s*(?:\/\/|\*|\/\*)/.test(line) && /['"`]astryx experimental theme editor(?: |['"`])/.test(line)));
  assert.deepEqual(printers, []);
});

test('help and the command tree', async t => {
  const L = vueProject(t);
  for (const args of [['--help'], ['new', '--help'], ['set', '--help'], ['show', '--help'], ['undo', '--help'], ['how', '--help'], ['compile', '--help'], ['check', '--help'], ['sync', '--help'], ['preview', '--help'], []]) {
    const r = await runLocal(L, args);
    assert.equal(r.status, 0, args.join(' '));
    assert.match(r.stdout, /Usage: syntrofic theme editor/);
  }
  const help = await runLocal(L, ['--help']);
  for (const command of ['new', 'set', 'show', 'undo', 'how', 'compile', 'check', 'sync', 'preview']) assert.match(help.stdout, new RegExp(`\\n  ${command} \\[options\\]`));
});

test('the parser refuses as the oracle\'s parser does', {skip, timeout: 300_000}, async t => {
  const O = oracleProject(t);
  const L = vueProject(t);
  // An unknown subcommand: the oracle's message (its path names the
  // `experimental` group, which syntrofic has not) and its lines, in order.
  const unknown = await both(O, L, ['bogus', '--json']);
  assert.equal(unknown.local.status, 1);
  assert.equal(unknown.local.json.code, unknown.oracle.json.code);
  assert.equal(unknown.local.json.error, unknown.oracle.json.error.replace("'experimental theme editor ", "'theme editor "));
  const names = unknown.local.json.suggestions.map(x => x.name);
  const oracleNames = unknown.oracle.json.suggestions.map(x => x.name);
  assert.deepEqual(names.filter(n => oracleNames.includes(n)), oracleNames);
  // A missing theme, with no theme here and with exactly one.
  const mismatches = [];
  const check = async args => {
    const {oracle, local} = await both(O, L, [...args, '--json']);
    if (oracle.status !== local.status || JSON.stringify(refusal(oracle.json)) !== JSON.stringify(refusal(local.json))) {
      mismatches.push({args: args.join(' '), oracle: refusal(oracle.json), local: refusal(local.json) ?? local.stderr});
    }
  };
  for (const args of [['new'], ['show'], ['undo']]) await check(args);
  const text = await both(O, L, ['show']);
  assert.equal(text.local.stderr, text.oracle.stderr);
  const made = await both(O, L, ['new', 'brand']);
  assert.equal(made.local.status, 0, made.local.stderr);
  for (const args of [['show'], ['undo'], ['new'], ['new', 'x', '--force'], ['new', 'x', '--png=yes'], ['new', 'x', '--like', 'neutral', '--like', 'stone'],
    ['new', 'x', '--mode', 'light-only', '--mode', 'dark-only'], ['new', 'x', '--headings', 'bold', '--headings', 'tight', '--corners', 'bogus'],
    ['new', 'my', 'brand'], ['show', 'brand', 'extra'], ['show', 'brand', '--section', 'actions', '--section', 'data'], ['undo', 'brand', '--bogus']]) await check(args);
  assert.deepEqual(mismatches, []);
});

test('set and how load their ports, or say they are not yet available', async t => {
  const L = vueProject(t);
  for (const [command, file] of [['set', 'theme-editor-set.mjs'], ['how', 'theme-editor-how.mjs']]) {
    if (fs.existsSync(path.join(repo, 'scripts', file))) continue;
    const r = await runLocal(L, [command, 'brand', 'corners', 'pill', '--json']);
    assert.equal(r.status, 1);
    assert.equal(r.json.code, 'ERR_NOT_AVAILABLE');
    assert.match(r.json.error, new RegExp(`^${command} is not yet available in syntrofic theme editor: scripts/${file} has not been ported yet\\.`));
  }
});

function holdLock(cwd, name) {
  const lock = themeLockPath(cwd, name);
  fs.mkdirSync(lock, {recursive: true});
  fs.writeFileSync(path.join(lock, 'owner.json'), JSON.stringify({pid: process.pid, host: os.hostname(), at: Date.now()}));
  return lock;
}

test('a command on a theme another command holds is busy, with the command to run again', async t => {
  const L = vueProject(t);
  fs.mkdirSync(path.join(L, 'themes/brand'), {recursive: true});
  fs.writeFileSync(path.join(L, 'themes/brand/brand.settings.json'), '{"name": "brand", "mode": "both", "settings": [], "lifted": []}\n');
  const lock = holdLock(L, themeLockName('brand'));
  assert.match(path.basename(lock), /^[0-9a-f]{16}-theme-brand\.lock$/);
  const env = {SYNTROFIC_THEME_SYNC_LOCK_WAIT_MS: '200'};
  for (const [args, again] of [
    [['undo', 'brand'], 'syntrofic theme editor undo brand'],
    [['undo', 'brand', 'corners', '--on', 'card'], 'syntrofic theme editor undo brand corners --on card'],
    [['show', 'brand', '--section', 'data'], 'syntrofic theme editor show brand --section data'],
    [['new', 'brand2', '--like', 'stone'], null],
  ]) {
    const holds = args[1] === 'brand2' ? holdLock(L, themeLockName('brand2')) : lock;
    const r = await runLocal(L, [...args, '--json'], env);
    assert.equal(r.status, 1, args.join(' '));
    assert.equal(r.json.code, 'ERR_THEME_BUSY');
    assert.match(r.json.error, new RegExp(`^Another command has been changing ${args[1]} for 30 seconds \\(process ${process.pid} on `));
    assert.deepEqual(r.json.suggestions, [{name: again ?? 'syntrofic theme editor new brand2 --like stone', reason: 'run it again once the other command ends'}]);
    assert.ok(fs.existsSync(holds), 'the holder keeps its lock');
  }
  assert.equal(fs.existsSync(path.join(L, 'themes/brand2')), false, 'a busy new writes nothing');
});

test('the preview registry takes the upstream preview lock, never a project-root lock file', async t => {
  const L = vueProject(t);
  fs.mkdirSync(path.join(L, 'src/website'), {recursive: true});
  fs.writeFileSync(path.join(L, 'src/website/router.ts'), '');
  const lock = holdLock(L, 'preview');
  assert.match(path.basename(lock), /^[0-9a-f]{16}-preview\.lock$/);
  const r = await runLocal(L, ['preview', 'remove'], {SYNTROFIC_THEME_SYNC_LOCK_WAIT_MS: '200'});
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^Another command has been changing preview for 30 seconds/);
  fs.rmSync(lock, {recursive: true});
  const free = await runLocal(L, ['preview', 'remove']);
  assert.equal(free.status, 0, free.stderr);
  assert.deepEqual(JSON.parse(free.stdout), {theme: null, pages: []});
  assert.equal(fs.existsSync(path.join(L, '.syntrofic-theme-editor.lock')), false);
});
