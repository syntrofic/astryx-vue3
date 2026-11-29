// Focused publish-chain checks for bare `sync-theme-editor --check`.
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
  const cwd = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'syntrofic-theme-check-')));
  t.after(() => fs.rmSync(cwd, {recursive: true, force: true}));
  fs.mkdirSync(path.join(cwd, 'themes/min'), {recursive: true});
  fs.mkdirSync(path.join(cwd, 'src'), {recursive: true});
  fs.mkdirSync(path.join(cwd, 'node_modules/@syntrofic'), {recursive: true});
  fs.symlinkSync(path.join(repo, 'packages/core'), path.join(cwd, 'node_modules/@syntrofic/core'), 'dir');
  fs.symlinkSync(fs.realpathSync(path.join(repo, 'node_modules/vue')), path.join(cwd, 'node_modules/vue'), 'dir');
  return cwd;
}

function writeSettings(cwd, rows = validRows()) {
  fs.writeFileSync(path.join(cwd, 'themes/min/min.settings.json'), `${JSON.stringify({
    like: 'none',
    mode: 'both',
    settings: rows,
  }, null, 2)}\n`);
}

function validRows() {
  return [
    {source: 'token', thing: '--color-accent', value: '#005fcc'},
    {source: 'token', thing: '--spacing-4', value: 'calc(var(--spacing-2) * 2)'},
  ];
}

function sync(cwd, args) {
  return spawnSync(process.execPath, [syncScript, 'min', ...args], {cwd, encoding: 'utf8', timeout: 120_000});
}

function publish(cwd) {
  const result = sync(cwd, ['--compile', '--from-settings', '--register', '--json']);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result;
}

function treeState(root) {
  const state = new Map();
  const walk = folder => {
    for (const name of fs.readdirSync(folder).sort()) {
      const file = path.join(folder, name);
      const stat = fs.lstatSync(file);
      const rel = path.relative(root, file).split(path.sep).join('/');
      if (stat.isDirectory()) walk(file);
      else if (stat.isFile()) state.set(rel, fs.readFileSync(file));
    }
  };
  if (fs.existsSync(root)) walk(root);
  return state;
}

function assertTreeEqual(actual, expected, label) {
  assert.deepEqual([...actual.keys()].sort(), [...expected.keys()].sort(), `${label}: file list`);
  for (const [file, bytes] of expected) {
    assert.ok(actual.get(file)?.equals(bytes), `${label}: ${file} bytes`);
  }
}

// A check holds the theme's lock while it reads, as the fixed compile
// --check does, in node_modules/.cache/astryx-theme/locks (outside the
// project's files), and leaves no lock behind; there is no root lock file.
function assertNoLock(cwd) {
  assert.equal(fs.existsSync(path.join(cwd, '.syntrofic-theme-editor.lock')), false, 'no project-root lock file');
  const locks = path.join(cwd, 'node_modules/.cache/astryx-theme/locks');
  assert.deepEqual(fs.existsSync(locks) ? fs.readdirSync(locks) : [], [], 'check must not leave a theme lock behind');
}

function withoutInput(state, name) {
  const copy = new Map(state);
  copy.delete(name);
  return copy;
}

test('bare --check is write-free and reports missing, stale and owned obsolete copy artifacts', {timeout: 180_000}, t => {
  const cwd = fixture(t);
  writeSettings(cwd);
  publish(cwd);

  const sourceBefore = treeState(path.join(cwd, 'themes/min'));
  const copyBefore = treeState(path.join(cwd, 'src/themes/min'));
  const registryBefore = fs.readFileSync(path.join(cwd, 'src/syntrofic-themes.js'));

  const clean = sync(cwd, ['--check', '--json']);
  assert.equal(clean.status, 0, clean.stderr || clean.stdout);
  const cleanOutput = JSON.parse(clean.stdout);
  assert.equal(cleanOutput.upToDate, true);
  assert.deepEqual(cleanOutput.changes, []);
  assert.equal(cleanOutput.code, undefined);
  assertTreeEqual(treeState(path.join(cwd, 'themes/min')), sourceBefore, 'clean check theme folder');
  assertTreeEqual(treeState(path.join(cwd, 'src/themes/min')), copyBefore, 'clean check app copy');
  assert.ok(fs.readFileSync(path.join(cwd, 'src/syntrofic-themes.js')).equals(registryBefore), 'clean check registry bytes');
  assertNoLock(cwd);

  fs.rmSync(path.join(cwd, 'src/themes/min/min.js'));
  const copyCss = path.join(cwd, 'src/themes/min/min.css');
  fs.writeFileSync(copyCss, Buffer.concat([fs.readFileSync(copyCss), Buffer.from('\n/* hand edit */\n')]));
  fs.writeFileSync(path.join(cwd, 'src/themes/min/min.variants.d.ts'),
    '/* Written by Syntrofic theme editor sync for min. Edit the source in themes/min/. */\nexport {};\n');
  const mutatedCopy = treeState(path.join(cwd, 'src/themes/min'));

  const stale = sync(cwd, ['--check', '--json']);
  assert.equal(stale.status, 1, stale.stderr || stale.stdout);
  const output = JSON.parse(stale.stdout);
  assert.equal(output.upToDate, false);
  assert.equal(output.code, 'ERR_THEME_STALE');
  const reasons = new Map(output.changes.map(change => [change.path, change.reason]));
  assert.equal(reasons.get('src/themes/min/min.js'), 'missing');
  assert.equal(reasons.get('src/themes/min/min.css'), 'stale');
  assert.equal(reasons.get('src/themes/min/min.variants.d.ts'), 'obsolete');
  assertTreeEqual(treeState(path.join(cwd, 'themes/min')), sourceBefore, 'stale check theme folder');
  assertTreeEqual(treeState(path.join(cwd, 'src/themes/min')), mutatedCopy, 'stale check app copy');
  assert.ok(fs.readFileSync(path.join(cwd, 'src/syntrofic-themes.js')).equals(registryBefore), 'stale check registry bytes');
  assertNoLock(cwd);
});

test('bare --check reads current settings and authored source in memory before comparing artifacts', {timeout: 240_000}, t => {
  const cwd = fixture(t);
  writeSettings(cwd);
  publish(cwd);

  const sourceBefore = treeState(path.join(cwd, 'themes/min'));
  const copyBefore = treeState(path.join(cwd, 'src/themes/min'));
  const cssBefore = fs.readFileSync(path.join(cwd, 'themes/min/min.css'));

  // A valid settings edit is not silently up to date: the check compiles the
  // current JSON in memory and reports the generated outputs it would change.
  const rows = validRows();
  rows[0] = {...rows[0], value: '#0066cc'};
  writeSettings(cwd, rows);
  const validDrift = sync(cwd, ['--check', '--json']);
  assert.equal(validDrift.status, 1, validDrift.stderr || validDrift.stdout);
  const drift = JSON.parse(validDrift.stdout);
  assert.equal(drift.upToDate, false);
  assert.equal(drift.code, 'ERR_THEME_STALE');
  const driftReasons = new Map(drift.changes.map(change => [change.path, change.reason]));
  assert.equal(driftReasons.get('themes/min/min.settings.ts'), 'stale');
  assert.equal(driftReasons.get('themes/min/min.css'), 'stale');
  assert.equal(driftReasons.get('src/themes/min/min.css'), 'stale');
  assertTreeEqual(withoutInput(treeState(path.join(cwd, 'themes/min')), 'min.settings.json'), withoutInput(sourceBefore, 'min.settings.json'), 'valid-drift check theme folder');
  assertTreeEqual(treeState(path.join(cwd, 'src/themes/min')), copyBefore, 'valid-drift check app copy');
  assertNoLock(cwd);

  // The source is read too, not only the already built artifacts. Restore the
  // canonical valid settings first; the only new input is the damaged source.
  writeSettings(cwd);
  const themeFile = path.join(cwd, 'themes/min/min.theme.ts');
  const authoredBefore = fs.readFileSync(themeFile);
  fs.writeFileSync(themeFile, `${authoredBefore}\nconst broken = (;\n`);
  const brokenSource = sync(cwd, ['--check', '--json']);
  assert.equal(brokenSource.status, 1, brokenSource.stderr || brokenSource.stdout);
  assert.match(brokenSource.stderr, /min\.theme\.ts does not parse/);
  assert.equal(fs.readFileSync(themeFile).toString('utf8'), `${authoredBefore}\nconst broken = (;\n`);
  assert.ok(fs.readFileSync(path.join(cwd, 'themes/min/min.css')).equals(cssBefore), 'source diagnostic must not rewrite CSS');
  assertTreeEqual(treeState(path.join(cwd, 'src/themes/min')), copyBefore, 'source diagnostic app copy');
  assertNoLock(cwd);

  // Saved settings are validated even though the previously generated
  // settings module and copied artifacts are internally consistent.
  fs.writeFileSync(themeFile, authoredBefore);
  const invalid = validRows();
  invalid[1] = {...invalid[1], value: 'calc(var(--spacign-2) * 2)'};
  writeSettings(cwd, invalid);
  const invalidSettings = sync(cwd, ['--check', '--json']);
  assert.equal(invalidSettings.status, 1, invalidSettings.stderr || invalidSettings.stdout);
  // The fixed editor's first line; its did-you-mean is a suggestion, not words of the message.
  assert.match(invalidSettings.stderr, /--spacign-2 is not a design token, so var\(--spacign-2\) would read nothing\./);
  assert.equal(JSON.parse(invalidSettings.stderr).code, 'ERR_THEME_COPY');
  assertTreeEqual(withoutInput(treeState(path.join(cwd, 'themes/min')), 'min.settings.json'), withoutInput(sourceBefore, 'min.settings.json'), 'invalid-settings check theme folder');
  assertTreeEqual(treeState(path.join(cwd, 'src/themes/min')), copyBefore, 'invalid-settings check app copy');
  assertNoLock(cwd);
});
