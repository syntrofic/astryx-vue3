import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const repo = fileURLToPath(new URL('../..', import.meta.url));
const syncScript = path.join(repo, 'scripts/sync-theme-editor.mjs');

function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'syntrofic-theme-editor-before-after-'));
  t.after(() => fs.rmSync(cwd, {recursive: true, force: true}));
  fs.mkdirSync(path.join(cwd, 'themes/min'), {recursive: true});
  fs.mkdirSync(path.join(cwd, 'src'), {recursive: true});
  fs.mkdirSync(path.join(cwd, 'node_modules/@syntrofic'), {recursive: true});
  fs.symlinkSync(path.join(repo, 'packages/core'), path.join(cwd, 'node_modules/@syntrofic/core'), 'dir');
  fs.symlinkSync(fs.realpathSync(path.join(repo, 'node_modules/vue')), path.join(cwd, 'node_modules/vue'), 'dir');
  return cwd;
}

function writeSettings(cwd, rows) {
  fs.writeFileSync(path.join(cwd, 'themes/min/min.settings.json'), `${JSON.stringify({
    like: 'none',
    mode: 'both',
    settings: rows,
  }, null, 2)}\n`);
}

function sync(cwd, args = []) {
  const result = spawnSync(process.execPath, [syncScript, 'min', '--compile', '--from-settings', '--json', ...args], {cwd, encoding: 'utf8', timeout: 240_000});
  assert.equal(result.status, 0, result.stderr?.slice(0, 400));
  return JSON.parse(result.stdout);
}

function check(cwd) {
  return spawnSync(process.execPath, [syncScript, 'min', '--check', '--json'], {cwd, encoding: 'utf8', timeout: 240_000});
}

function receipt(cwd) {
  return JSON.parse(fs.readFileSync(path.join(cwd, 'themes/min/.syntrofic-theme-build.json'), 'utf8'));
}

test('contrast newness follows the change: all new on first build, none on republish, only caused after an edit', t => {
  const cwd = fixture(t);

  // A clean baseline: no problems at all, so nothing is new either.
  writeSettings(cwd, [{source: 'token', thing: '--color-accent', value: '#005fcc'}]);
  const clean = sync(cwd);
  assert.deepEqual(clean.colorProblems ?? [], [], `baseline is clean: ${JSON.stringify(clean.colorProblems?.slice(0, 2))}`);
  assert.deepEqual(clean.newColorProblems, [], 'a clean first build reports an empty new list, present as an array');
  assert(Array.isArray(clean.newColorProblems), 'the new list is emitted even when empty, as the fixed editor emits newProblems');

  // A bad edit: every problem it causes is new, measured against the clean build.
  writeSettings(cwd, [{source: 'token', thing: '--color-accent', value: '#eeeeee'}]);
  const caused = sync(cwd);
  assert.ok((caused.colorProblems ?? []).length > 0, 'the edit causes measured problems');
  assert.deepEqual(caused.newColorProblems, caused.colorProblems,
    'against a clean before state every problem is newly caused');

  // The same state republished: the full list still reports, but nothing is
  // newly caused — the problems the theme already has are not new, as the
  // fixed editor filters commitTheme's list against the before snapshot.
  const settled = sync(cwd);
  assert.deepEqual(settled.newColorProblems, [], 'a republish of the same state causes nothing new');
  assert.equal(settled.colorProblems.length, caused.colorProblems.length, 'the full list keeps reporting the theme\'s problems');
  assert.equal(settled.changes.length, 0, 'the build is byte-stable once settled');

  // A ratio-only move: the same pairs fail with worse ratios, but the
  // problem keys name the pairing whatever its ratio — nothing is new.
  writeSettings(cwd, [{source: 'token', thing: '--color-accent', value: '#dddddd'}]);
  const moved = sync(cwd);
  assert.deepEqual(moved.newColorProblems, [], 'a ratio-only move is not a new problem');
  assert.ok(moved.colorProblems.length > 0, 'the moved problems still report in the full list');
});

test('a genuinely new pairing joins the new list while pre-existing problems stay out of it', t => {
  const cwd = fixture(t);
  writeSettings(cwd, [{source: 'token', thing: '--color-accent', value: '#eeeeee'}]);
  const first = sync(cwd);
  assert.ok(first.colorProblems.length > 0, 'accent problems exist');
  sync(cwd); // settle: the accent problems are now the before state

  // Add an independent failure: dark body background under dark text.
  writeSettings(cwd, [
    {source: 'token', thing: '--color-accent', value: '#eeeeee'},
    {source: 'token', thing: '--color-background-body', value: '#222222'},
  ]);
  const widened = sync(cwd);
  assert.ok(widened.colorProblems.length > first.colorProblems.length, 'the second edit widens the full list');
  assert.ok(widened.newColorProblems.length > 0, 'the new pairings are newly caused');
  assert.ok(widened.newColorProblems.length < widened.colorProblems.length,
    'the pre-existing accent problems stay out of the new list');
  for (const row of widened.newColorProblems) {
    assert.ok(!row.problem.includes('calendar-day') || !first.colorProblems.some(({problem}) => problem === row.problem),
      'no new row repeats a problem the before state already had verbatim');
  }

  // Settle again: everything is the theme's own now.
  const settled = sync(cwd);
  assert.deepEqual(settled.newColorProblems, []);
});

test('the build receipt records canonical settings and deterministic contrast provenance, and check agrees', t => {
  const cwd = fixture(t);
  writeSettings(cwd, [
    {source: 'token', thing: '--color-accent', value: '#eeeeee'},
    {source: 'token', thing: '--color-accent', value: '#1f6feb', on: 'button', state: 'Hover'},
  ]);
  const published = sync(cwd);
  assert.ok((published.colorProblems ?? []).length > 0, 'the theme has measured problems for the check to surface');

  // The respelled state row is rewritten in the file and recorded in the
  // receipt in the canonical spelling the compile read it in.
  const fileRows = JSON.parse(fs.readFileSync(path.join(cwd, 'themes/min/min.settings.json'), 'utf8'));
  assert.equal(fileRows.settings[1].state, 'hover', 'the settings file is persisted in canonical spellings');
  const record = receipt(cwd);
  assert.equal(record.canonicalSettings?.settings?.[1]?.state, 'hover', 'the receipt records the canonical rows the build was made from');
  assert.equal(record.canonicalSettings.mode, 'both', 'the recorded object carries the whole-theme mode');

  // Contrast provenance: deterministic build-state facts only — no timings,
  // no cache state, no transition-dependent counts.
  assert.ok(record.contrast, 'the receipt carries contrast provenance');
  assert.ok(record.contrast.key?.length >= 32, 'the census cache key is recorded');
  assert.equal(typeof record.contrast.pairs, 'number');
  assert.equal(typeof record.contrast.problems, 'number');
  assert.equal(typeof record.contrast.unchecked, 'number');
  assert.equal(record.contrast.newProblems, undefined, 'newness is a property of the transition, not the build');
  assert.equal(record.contrast.durationMs, undefined, 'timings never join a deterministic receipt');
  assert.equal(record.contrast.cache, undefined, 'cache state never joins a deterministic receipt');

  // A check right after the publish is clean: the in-memory compile
  // reproduces the receipt byte-for-byte.
  const verification = check(cwd);
  assert.equal(verification.status, 0, verification.stderr?.slice(0, 300));
  const checkOut = JSON.parse(verification.stdout);
  assert.equal(checkOut.upToDate, true, `check after publish is clean: ${JSON.stringify(checkOut.changes)}`);
  assert(Array.isArray(checkOut.colorProblems), 'the check still surfaces the full problem list');
  assert.deepEqual(checkOut.newColorProblems, [], 'a check is write-free: it causes nothing itself');

  // And a republish is byte-stable, receipt included.
  const again = sync(cwd);
  assert.equal(again.changes.length, 0, `nothing churns: ${JSON.stringify(again.changes)}`);
});

test('the generated settings module stamps the theme source hash, covering local imports but not generated modules', t => {
  const cwd = fixture(t);
  writeSettings(cwd, [{source: 'token', thing: '--color-accent', value: '#005fcc'}]);
  sync(cwd);

  const settingsText = () => fs.readFileSync(path.join(cwd, 'themes/min/min.settings.ts'), 'utf8');
  const stamp = () => /\/\/ Built with (\S+\.theme\.ts) ([0-9a-f]{16})\./.exec(settingsText());
  const first = stamp();
  assert(first, `the stamp line is present: ${settingsText().split('\n').slice(0, 4).join(' | ')}`);
  assert.equal(first[1], 'min.theme.ts', 'the stamp names the theme source file');

  // Stable across identical compiles, even though the settings module
  // itself is regenerated — the generated settings module is excluded from
  // the hash, as the fixed editor excludes it.
  writeSettings(cwd, [{source: 'token', thing: '--color-accent', value: '#1f6feb'}]);
  sync(cwd);
  assert.equal(stamp()?.[2], first[2], 'a settings-only change does not move the source hash');

  // A local import joins the hash: adding one moves it.
  fs.writeFileSync(path.join(cwd, 'themes/min/helpers.ts'), 'export const accentGround = "#dddddd";\n');
  const themePath = path.join(cwd, 'themes/min/min.theme.ts');
  const themeText = fs.readFileSync(themePath, 'utf8');
  fs.writeFileSync(themePath, themeText.replace(
    "import {minSettings} from './min.settings';",
    "import {minSettings} from './min.settings';\nimport {accentGround} from './helpers';\nvoid accentGround;",
  ));
  sync(cwd);
  const withHelper = stamp();
  assert(withHelper?.[2] && withHelper[2] !== first[2], 'importing a local helper joins it to the hash');

  // And the helper's own content is covered.
  fs.writeFileSync(path.join(cwd, 'themes/min/helpers.ts'), 'export const accentGround = "#cccccc";\n');
  sync(cwd);
  const helperEdited = stamp();
  assert(helperEdited?.[2] && helperEdited[2] !== withHelper[2], 'editing the helper moves the hash');

  // Reverting the helper restores the earlier hash exactly — the stamp is
  // a pure function of the covered content.
  fs.writeFileSync(path.join(cwd, 'themes/min/helpers.ts'), 'export const accentGround = "#dddddd";\n');
  sync(cwd);
  assert.equal(stamp()?.[2], withHelper[2], 'the hash is content-addressed');
});

test('the compile threads canonicalSettings exactly when rows are respelled, and the sync consumes it', async t => {
  const cwd = fixture(t);
  writeSettings(cwd, [
    {source: 'token', thing: '--color-accent', value: '#1f6feb', on: 'button', state: ':HOVER'},
  ]);
  const {compileThemeEditorSource} = await import('../theme-editor-compile.mjs');
  const source = path.join(cwd, 'themes/min');
  const compile = async () => compileThemeEditorSource({
    cwd, folder: source, slug: 'min', binding: 'minTheme', file: path.join(source, 'min.theme.ts'),
    settings: JSON.parse(fs.readFileSync(path.join(source, 'min.settings.json'), 'utf8')),
    paletteInput: {}, needsSource: !fs.existsSync(path.join(source, 'min.theme.ts')),
    fail: message => new Error(message),
  });

  const first = await compile();
  assert(first.canonicalSettings, 'a respelled row surfaces the canonical object');
  assert.equal(first.canonicalSettings.settings[0].state, 'hover', 'the canonical row carries the read spelling');
  assert.equal(typeof first.contrast?.newProblems, 'number', 'the compile provenance counts new problems');
  assert(first.contrast.before == null, 'the first compile has no before state');

  // The sync rewrites the settings file from the compile's own canonical
  // object — after which the compile threads nothing, because the file's
  // spellings are already the reader's.
  sync(cwd);
  const second = await compile();
  assert.equal(second.canonicalSettings, undefined, 'an already-canonical file threads no rewrite');
  assert.equal(second.contrast.before, 'receipt', 'the second compile measures against the last build');
});
