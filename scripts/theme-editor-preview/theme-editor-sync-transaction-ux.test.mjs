// Focused transaction UX and lineage coverage for the standalone sync path.
import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {LEASE_RENEW_MS, SILENT_MS, refuseIfLockLost, syncLockNames, themeLockName, themeLockPath, withThemeLocks} from '../sync-theme-editor.mjs';
import {readEditorSettingsAsMeant} from '../theme-editor-settings.mjs';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const repo = fileURLToPath(new URL('../..', import.meta.url));
const syncScript = path.join(repo, 'scripts/sync-theme-editor.mjs');

function fixture(t) {
  const cwd = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'syntrofic-theme-sync-ux-')));
  t.after(() => fs.rmSync(cwd, {recursive: true, force: true}));
  fs.mkdirSync(path.join(cwd, 'themes/min'), {recursive: true});
  fs.mkdirSync(path.join(cwd, 'src'), {recursive: true});
  fs.mkdirSync(path.join(cwd, 'node_modules/@syntrofic'), {recursive: true});
  fs.symlinkSync(path.join(repo, 'packages/core'), path.join(cwd, 'node_modules/@syntrofic/core'), 'dir');
  fs.symlinkSync(fs.realpathSync(path.join(repo, 'node_modules/vue')), path.join(cwd, 'node_modules/vue'), 'dir');
  fs.writeFileSync(path.join(cwd, 'themes/min/min.settings.json'), `${JSON.stringify({
    like: 'none', mode: 'both',
    settings: [{source: 'token', thing: '--font-family-body', value: 'Inter, sans-serif'}],
  }, null, 2)}\n`);
  return cwd;
}
function writePortableBuild(cwd) {
  fs.writeFileSync(path.join(cwd, 'themes/min/min.js'), 'export const minTheme = {name: "min"};\n');
  fs.writeFileSync(path.join(cwd, 'themes/min/min.css'), '/* test build */\n');
}
function sync(cwd, args) {
  // The busy window defaults to the fixed editor's 30 seconds; tests use a
  // short one so lock contention fails fast while still exercising the wait.
  return spawnSync(process.execPath, [syncScript, 'min', ...args], {
    cwd, encoding: 'utf8',
    env: {...process.env, SYNTROFIC_THEME_SYNC_LOCK_WAIT_MS: '250'},
  });
}

// The fixed editor's lock layout (Astryx 0.7.17 _adapter.mjs lockDir and
// withLock): node_modules/.cache/astryx-theme/locks/<hash16>-theme-<slug>.lock,
// the hash of the project path as seen from the lock folder.
const lockFolder = cwd => path.join(cwd, 'node_modules/.cache/astryx-theme/locks');
const lockKey = createHash('sha256').update('../../../..').digest('hex').slice(0, 16);
const lockPathOf = (cwd, name) => path.join(lockFolder(cwd), `${lockKey}-${name}.lock`);
function holdLock(cwd, name, owner) {
  const lockDir = lockPathOf(cwd, name);
  fs.mkdirSync(lockDir, {recursive: true});
  fs.writeFileSync(path.join(lockDir, 'owner.json'), JSON.stringify(owner));
  return lockDir;
}
const busyText = (name, owner, lockDir) => new RegExp(`^Another command has been changing ${name} for 30 seconds \\(process ${owner.pid} on ${owner.host.replace(/[.]/g, '\\.')}, holding it \\d+ s\\)\\. Nothing was changed; run this command again once the other one ends\\. If no astryx command is running, the lock is left from one that stopped: remove the folder ${lockDir.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}\\.$`);

test('the sync holds the fixed editor\'s per-theme folder lock and leaves nothing behind', t => {
  const cwd = fixture(t);
  writePortableBuild(cwd);
  const run = sync(cwd, ['--json']);
  assert.equal(run.status, 0, run.stderr || run.stdout);
  assert.equal(fs.existsSync(path.join(cwd, '.syntrofic-theme-editor.lock')), false, 'no project-root lock file');
  assert.deepEqual(fs.readdirSync(lockFolder(cwd)), [], 'the lock folder is released after publication');
  assert.equal(fs.existsSync(path.join(cwd, 'src/themes/min/min.js')), true);
});

test('lock contention names the live owner with the fixed busy text and changes nothing', t => {
  const cwd = fixture(t);
  writePortableBuild(cwd);
  const owner = {pid: process.pid, host: os.hostname(), at: Date.now() - 4000};
  const lockDir = holdLock(cwd, 'theme-min', owner);
  const busy = sync(cwd, ['--json']);
  assert.equal(busy.status, 1);
  const error = JSON.parse(busy.stderr);
  assert.equal(error.code, 'ERR_THEME_BUSY');
  assert.match(error.message, busyText('min', owner, lockDir));
  assert.ok(Number(/holding it (\d+) s/.exec(error.message)[1]) >= 4);
  assert.equal(fs.existsSync(path.join(cwd, 'src/themes/min/min.js')), false, 'a busy lock changes nothing');
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(lockDir, 'owner.json'), 'utf8')), owner, 'another holder\'s lock is never removed');

  // A check waits for a change in progress as the fixed compile --check
  // does: it holds the same lock, so it is busy too, and writes nothing.
  const check = sync(cwd, ['--check', '--json']);
  assert.equal(check.status, 1);
  assert.equal(JSON.parse(check.stderr).code, 'ERR_THEME_BUSY');
  assert.equal(fs.existsSync(path.join(cwd, 'src/themes/min')), false);
});

test('a lock whose holder is gone, or held from another computer past its window, is taken over', t => {
  const cwd = fixture(t);
  writePortableBuild(cwd);
  // The holder's process here no longer runs.
  holdLock(cwd, 'theme-min', {pid: 99999999, host: os.hostname(), at: Date.parse('2020-01-01T00:00:00Z')});
  const dead = sync(cwd, ['--json']);
  assert.equal(dead.status, 0, dead.stderr || dead.stdout);
  assert.equal(fs.existsSync(path.join(cwd, 'src/themes/min/min.js')), true, 'a lock whose process is gone is taken over');
  assert.deepEqual(fs.readdirSync(lockFolder(cwd)), []);

  // Another computer's lock whose folder has stood unrenewed for longer
  // than an install takes (cache.mjs FOREIGN_LOCK_MS, 20 minutes).
  fs.rmSync(path.join(cwd, 'src/themes'), {recursive: true});
  const lockDir = holdLock(cwd, 'theme-min', {pid: 4242, host: 'another-computer', at: Date.now() - 3_600_000});
  const old = new Date(Date.now() - 3_600_000);
  fs.utimesSync(lockDir, old, old);
  const foreign = sync(cwd, ['--json']);
  assert.equal(foreign.status, 0, foreign.stderr || foreign.stdout);
  assert.equal(fs.existsSync(path.join(cwd, 'src/themes/min/min.js')), true);
  assert.deepEqual(fs.readdirSync(lockFolder(cwd)), []);
});

test('registering takes the app theme registry lock beside the theme lock', t => {
  const cwd = fixture(t);
  writePortableBuild(cwd);
  const owner = {pid: process.pid, host: os.hostname(), at: Date.now()};
  const lockDir = holdLock(cwd, 'app-themes', owner);
  const busy = sync(cwd, ['--register', '--json']);
  assert.equal(busy.status, 1);
  assert.match(JSON.parse(busy.stderr).message, busyText('app-themes', owner, lockDir));
  // `app-themes` sorts before `theme-min`: the theme lock was never taken.
  assert.deepEqual(fs.readdirSync(lockFolder(cwd)), [path.basename(lockDir)]);
  assert.equal(fs.existsSync(path.join(cwd, 'src/syntrofic-themes.js')), false);
  const plain = sync(cwd, ['--json']);
  assert.equal(plain.status, 0, plain.stderr || plain.stdout);
});

test('a lock held by the fixed CLI itself keeps this sync waiting, as two fixed commands would', async t => {
  const folderLock = path.join(repo, '.reference/node_modules/@astryxdesign/cli/foundation/release/folder-lock.mjs');
  if (!fs.existsSync(folderLock)) {
    t.skip('the pinned reference CLI is not installed');
    return;
  }
  const {withFolderLock} = await import(folderLock);
  const cwd = fixture(t);
  writePortableBuild(cwd);
  // The path the fixed withLock names for this project and theme.
  const lockDir = lockPathOf(cwd, 'theme-min');
  let busy;
  await withFolderLock(lockDir, async () => {
    busy = await new Promise(resolve => {
      const child = spawn(process.execPath, [syncScript, 'min', '--json'], {
        cwd, env: {...process.env, SYNTROFIC_THEME_SYNC_LOCK_WAIT_MS: '250'},
      });
      let stderr = '';
      child.stderr.on('data', chunk => { stderr += chunk; });
      child.on('close', status => resolve({status, stderr}));
    });
  }, {onBusy: () => { throw new Error('the fixed lock was not free'); }});
  assert.equal(busy.status, 1);
  const error = JSON.parse(busy.stderr);
  assert.equal(error.code, 'ERR_THEME_BUSY');
  assert.match(error.message, new RegExp(`process ${process.pid} on ${os.hostname().replace(/[.]/g, '\\.')}`));
  assert.equal(fs.existsSync(lockDir), false, 'the fixed CLI released its own lock');
  const after = sync(cwd, ['--json']);
  assert.equal(after.status, 0, after.stderr || after.stdout);
});

// In-process lock semantics with short timings (the fixed editor renews
// every 10 s and takes a silent lock over after 30 s; the options scale
// both down without changing the rules).
function lockProject(t) {
  const cwd = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'syntrofic-theme-lock-')));
  t.after(() => fs.rmSync(cwd, {recursive: true, force: true}));
  fs.mkdirSync(path.join(cwd, 'node_modules/@syntrofic'), {recursive: true});
  fs.symlinkSync(path.join(repo, 'packages/core'), path.join(cwd, 'node_modules/@syntrofic/core'), 'dir');
  return cwd;
}

test('the lock path, record and lease are the fixed editor\'s', async t => {
  const cwd = lockProject(t);
  assert.equal(themeLockPath(cwd, 'theme-min'), lockPathOf(cwd, 'theme-min'));
  assert.equal(themeLockName('Brand Theme!'), 'theme-Brand_Theme_');
  assert.equal(LEASE_RENEW_MS, 10_000);
  assert.equal(SILENT_MS, 30_000);
  await withThemeLocks(cwd, ['theme-min'], async held => {
    const file = path.join(held[0].path, 'owner.json');
    const first = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.deepEqual(Object.keys(first).filter(key => key !== 'ns'), ['pid', 'host', 'at']);
    assert.equal(first.pid, process.pid);
    assert.equal(first.host, os.hostname());
    await sleep(90);
    const renewed = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.ok(renewed.beat >= 2, `beat ${renewed.beat}`);
    assert.equal(renewed.at, first.at, 'a renewal keeps the holder');
  }, {renewMs: 20});
  assert.equal(fs.existsSync(lockPathOf(cwd, 'theme-min')), false);
});

test('a renewing holder is never taken over, however long it holds; a silent one is', async t => {
  const cwd = lockProject(t);
  const timing = {renewMs: 15, silentMs: 120, pollMs: 10};
  // A holder on another computer (a host this process cannot check) that
  // renews its lease: the waiter sees the record change and stays busy.
  let release;
  const holding = withThemeLocks(cwd, ['theme-min'], () => new Promise(resolve => { release = resolve; }), {...timing, host: 'holder-host'});
  while (!release) await sleep(5);
  const started = Date.now();
  await assert.rejects(withThemeLocks(cwd, ['theme-min'], async () => assert.fail('taken over'), {...timing, waitMs: 400}), error => {
    assert.equal(error.code, 'ERR_THEME_BUSY');
    assert.match(error.message, /^Another command has been changing min for 30 seconds \(process \d+ on holder-host, holding it \d+ s\)/);
    return true;
  });
  assert.ok(Date.now() - started >= 400, 'held past three silence windows');
  release();
  await holding;

  // The same holder gone silent (no renewals): taken over once its record
  // has stood unchanged for the silence window.
  holdLock(cwd, 'theme-min', {pid: 4242, host: 'silent-host', at: Date.now()});
  const before = Date.now();
  let ran = false;
  await withThemeLocks(cwd, ['theme-min'], async held => {
    ran = true;
    assert.equal(JSON.parse(fs.readFileSync(path.join(held[0].path, 'owner.json'), 'utf8')).pid, process.pid);
  }, {...timing, waitMs: 5000});
  assert.ok(ran);
  assert.ok(Date.now() - before >= 120, 'not before the silence window');
});

test('a silent holder that is a live process here is never taken over', async t => {
  const cwd = lockProject(t);
  holdLock(cwd, 'theme-min', {pid: process.pid, host: os.hostname(), at: Date.now()});
  await assert.rejects(withThemeLocks(cwd, ['theme-min'], async () => {}, {silentMs: 30, pollMs: 10, waitMs: 200}),
    error => error.code === 'ERR_THEME_BUSY');
});

test('the wait starts again each time the lock changes hands', async t => {
  const cwd = lockProject(t);
  const lockDir = holdLock(cwd, 'theme-min', {pid: process.pid, host: os.hostname(), at: Date.now()});
  // A new holder every 60 ms for 360 ms, then free: a 150 ms window is never
  // spent on one holder, so the waiter gets the lock.
  let turns = 0;
  const handOver = setInterval(() => {
    turns++;
    if (turns > 6) {
      clearInterval(handOver);
      fs.rmSync(lockDir, {recursive: true, force: true});
      return;
    }
    fs.writeFileSync(path.join(lockDir, 'owner.json'), JSON.stringify({pid: process.pid, host: os.hostname(), at: Date.now() + turns}));
  }, 60);
  let ran = false;
  await withThemeLocks(cwd, ['theme-min'], async () => { ran = true; }, {pollMs: 10, waitMs: 150});
  clearInterval(handOver);
  assert.ok(ran);
});

test('several theme locks are taken in sorted order and all released on success and failure', async t => {
  const cwd = lockProject(t);
  await withThemeLocks(cwd, ['theme-b', 'theme-a', 'app-themes', 'theme-a'], async held => {
    assert.deepEqual(held.map(lock => lock.name), ['app-themes', 'theme-a', 'theme-b']);
    for (const lock of held) assert.ok(fs.existsSync(lock.path));
  });
  assert.deepEqual(fs.readdirSync(lockFolder(cwd)), []);

  // A held first lock: the later one is never taken while waiting.
  const live = {pid: process.pid, host: os.hostname(), at: Date.now()};
  const a = holdLock(cwd, 'theme-a', live);
  await assert.rejects(withThemeLocks(cwd, ['theme-b', 'theme-a'], async () => {}, {pollMs: 10, waitMs: 100}),
    error => error.code === 'ERR_THEME_BUSY' && error.message.includes('changing a for 30 seconds'));
  assert.equal(fs.existsSync(lockPathOf(cwd, 'theme-b')), false);
  fs.rmSync(a, {recursive: true});

  // A held later lock: the first one taken is released when the wait fails.
  const b = holdLock(cwd, 'theme-b', live);
  await assert.rejects(withThemeLocks(cwd, ['theme-a', 'theme-b'], async () => {}, {pollMs: 10, waitMs: 100}),
    error => error.code === 'ERR_THEME_BUSY' && error.message.includes('changing b for 30 seconds'));
  assert.deepEqual(fs.readdirSync(lockFolder(cwd)), [path.basename(b)]);
  fs.rmSync(b, {recursive: true});

  // The work failing releases every lock, and the error is the work's.
  await assert.rejects(withThemeLocks(cwd, ['theme-a', 'theme-b'], async () => {
    throw Object.assign(new Error('refused'), {code: 'ERR_THEME_COPY'});
  }), error => error.code === 'ERR_THEME_COPY');
  assert.deepEqual(fs.readdirSync(lockFolder(cwd)), []);
});

test('a lock taken over while held stops every write, and is left to its new holder', async t => {
  const cwd = lockProject(t);
  const other = {pid: 4242, host: 'another-computer', at: Date.now()};
  await assert.rejects(withThemeLocks(cwd, ['theme-a', 'theme-b'], async held => {
    refuseIfLockLost(held);
    fs.writeFileSync(path.join(held[1].path, 'owner.json'), JSON.stringify(other));
    refuseIfLockLost(held);
  }), error => {
    assert.equal(error.code, 'ERR_THEME_BUSY');
    assert.equal(error.message, "Another command took over the theme's lock while this one was stopped (Ctrl-Z, a sleeping computer, a debugger). This command's change was not applied, and it touched nothing more: the files stay as the other command left them. Run it again if you still want it.");
    return true;
  });
  assert.deepEqual(fs.readdirSync(lockFolder(cwd)), [path.basename(lockPathOf(cwd, 'theme-b'))]);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(lockPathOf(cwd, 'theme-b'), 'owner.json'), 'utf8')), other);
});

test('a sync names its theme, the registry when it registers, and a registered base it builds on', t => {
  const cwd = fixture(t);
  return (async () => {
    assert.deepEqual(await syncLockNames(cwd, 'min', {}), ['theme-min']);
    assert.deepEqual(await syncLockNames(cwd, 'min', {register: true}), ['app-themes', 'theme-min']);
    // A registered editor theme `brand`, and min's settings built on it.
    fs.mkdirSync(path.join(cwd, 'themes/brand'), {recursive: true});
    fs.writeFileSync(path.join(cwd, 'themes/brand/brand.settings.json'), '{"mode": "both", "settings": []}\n');
    fs.writeFileSync(path.join(cwd, 'themes/brand/brand.js'), 'export const brandTheme = {name: "brand"};\n');
    fs.writeFileSync(path.join(cwd, 'themes/brand/brand.css'), '/* brand */\n');
    const registered = spawnSync(process.execPath, [syncScript, 'brand', '--register', '--json'], {cwd, encoding: 'utf8'});
    assert.equal(registered.status, 0, registered.stderr || registered.stdout);
    const settingsPath = path.join(cwd, 'themes/min/min.settings.json');
    fs.writeFileSync(settingsPath, JSON.stringify({...JSON.parse(fs.readFileSync(settingsPath, 'utf8')), like: 'brand'}));
    assert.deepEqual(await syncLockNames(cwd, 'min', {compile: true, 'from-settings': true}), ['theme-brand', 'theme-min']);
    assert.deepEqual(await syncLockNames(cwd, 'min', {check: true, register: true}), ['app-themes', 'theme-brand', 'theme-min']);
    // Only a compile from settings reads the base.
    assert.deepEqual(await syncLockNames(cwd, 'min', {compile: true}), ['theme-min']);
    // The registered base is kept by the reader the sync uses.
    assert.equal(readEditorSettingsAsMeant(JSON.parse(fs.readFileSync(settingsPath, 'utf8')), {bases: ['brand']}).settings.like, 'brand');
  })();
});

test('a stopped sync releases its locks on the way out', async t => {
  const cwd = fixture(t);
  writePortableBuild(cwd);
  // A sync stopped with SIGTERM while it waits on a held registry lock:
  // the theme lock it already holds is never left behind.
  const live = {pid: process.pid, host: os.hostname(), at: Date.now()};
  holdLock(cwd, 'theme-zzz', live);
  const child = spawn(process.execPath, ['--input-type=module', '-e', `
    import {withThemeLocks} from ${JSON.stringify(pathToFileURL(syncScript).href)};
    await withThemeLocks(${JSON.stringify(cwd)}, ['theme-a', 'theme-zzz'], async () => {}, {pollMs: 10, waitMs: 60000});
  `], {cwd});
  while (!fs.existsSync(lockPathOf(cwd, 'theme-a'))) await sleep(10);
  child.kill('SIGTERM');
  const signal = await new Promise(resolve => child.on('close', (_status, sig) => resolve(sig)));
  assert.equal(signal, 'SIGTERM');
  assert.equal(fs.existsSync(lockPathOf(cwd, 'theme-a')), false);
  assert.equal(fs.existsSync(lockPathOf(cwd, 'theme-zzz')), true, 'another holder\'s lock stays');
});

test('build lineage receipt tracks the settings as read and warns when it no longer matches', {timeout: 120_000}, t => {
  const cwd = fixture(t);
  const first = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(first.status, 0, first.stderr || first.stdout);
  const receiptPath = path.join(cwd, 'themes/min/.syntrofic-theme-build.json');
  const receipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8'));
  assert.equal(receipt.lineage, 'syntrofic-theme-editor-sync/1');
  assert.match(receipt.settingsDigest, /^[0-9a-f]{64}$/);
  assert.deepEqual(receipt.versions.core, {name: '@syntrofic/core', version: '0.7.17'});
  assert.deepEqual(receipt.versions.oracle.cli, {name: '@astryxdesign/cli', version: '0.7.17'});
  assert.deepEqual(receipt.versions.oracle.core, {name: '@astryxdesign/core', version: '0.7.17'});
  const generatedSettings = fs.readFileSync(path.join(cwd, 'themes/min/min.settings.ts'), 'utf8');
  assert.match(generatedSettings, /\/\/ Built from settings [0-9a-f]{16} \(oracle CLI 0\.7\.17, Core 0\.7\.17\)\./);

  // Reader-level state spelling is canonical for lineage: writing the same
  // state in its read spelling is not a false build-stamp mismatch.
  const settingsPath = path.join(cwd, 'themes/min/min.settings.json');
  const data = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
  data.settings.push({source: 'property', on: 'step-label', state: ':Hover', thing: 'color', value: 'rgb(7 8 9)'});
  fs.writeFileSync(settingsPath, `${JSON.stringify(data, null, 2)}\n`);
  const second = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(second.status, 0, second.stderr || second.stdout);
  data.settings[data.settings.length - 1].state = 'hover';
  fs.writeFileSync(settingsPath, `${JSON.stringify(data, null, 2)}\n`);
  const third = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(third.status, 0, third.stderr || third.stdout);
  assert.ok(!(JSON.parse(third.stdout).warnings ?? []).some(w => /build lineage did not match/.test(w)));

  data.settings[0].value = 'Roboto, sans-serif';
  fs.writeFileSync(settingsPath, `${JSON.stringify(data, null, 2)}\n`);
  const fourth = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(fourth.status, 0, fourth.stderr || fourth.stdout);
  assert.ok((JSON.parse(fourth.stdout).warnings ?? []).some(w => /build lineage did not match the settings as read/.test(w)));

  // Version lineage is input too: a receipt written by other package facts is
  // planned again, as upstream staleBuild treats another CLI version.
  const versioned = JSON.parse(fs.readFileSync(receiptPath, 'utf8'));
  versioned.versions.oracle.cli.version = '0.7.16';
  fs.writeFileSync(receiptPath, `${JSON.stringify(versioned, null, 2)}\n`);
  const fifth = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(fifth.status, 0, fifth.stderr || fifth.stdout);
  assert.ok((JSON.parse(fifth.stdout).warnings ?? []).some(w => /other package versions/.test(w)));
});

test('a publishing sync persists canonical spellings in the settings file, as the fixed editor rewrites it', {timeout: 120_000}, t => {
  const cwd = fixture(t);
  const settingsPath = path.join(cwd, 'themes/min/min.settings.json');
  const data = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
  data.settings.push({source: 'property', on: 'step-label', state: ':Hover', thing: 'color', value: 'rgb(7 8 9)'});
  fs.writeFileSync(settingsPath, `${JSON.stringify(data, null, 2)}\n`);
  const run = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(run.status, 0, run.stderr || run.stdout);
  // Oracle-probed fixed-editor persistence: pseudo-colon state spelling is
  // stored in its read form. The saved font row stays exactly as written;
  // upstream readAsMeant never applies typed-input font debris rewrites.
  const stored = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
  assert.equal(stored.settings[0].value, 'Inter, sans-serif');
  assert.equal(stored.settings[1].state, 'hover');
  // The rewrite is part of the same transaction's planned changes.
  assert.ok((JSON.parse(run.stdout).changes ?? []).some(change =>
    change.path === 'themes/min/min.settings.json'));
  // A second sync reads the canonical file as already canonical: no new
  // lineage mismatch, no further rewrite.
  const again = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(again.status, 0, again.stderr || again.stdout);
  assert.ok(!(JSON.parse(again.stdout).warnings ?? []).some(w => /build lineage did not match/.test(w)));
  assert.ok(!(JSON.parse(again.stdout).changes ?? []).some(change =>
    change.path === 'themes/min/min.settings.json'));
});


test('oracle reader notes cover field forms, scope words, respellings and canonical persistence', {timeout: 120_000}, t => {
  const cwd = fixture(t);
  const settingsPath = path.join(cwd, 'themes/min/min.settings.json');
  fs.writeFileSync(settingsPath, `${JSON.stringify({
    mode: 'Dark',
    settings: [
      {Thing: 'corners', value: '0.5rem', Value: 'pill'},
      {setting: 'font', value: 'Poppins'},
      'text-size 18px',
      {thing: '--Color-Accent', value: '#334455', mode: 'night'},
      {thing: 'Color', value: 'rgb(1 2 3)', on: 'Step-Label'},
      {thing: 'opacity', value: '0.5', on: 'card', only: 'yes'},
      {thing: 'opacity', value: '0.7', on: 'card'},
      {thing: 'headings', value: 'tight', source: 'dial'},
    ],
  }, null, 2)}\n`);
  const run = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(run.status, 0, run.stderr || run.stdout);
  const result = JSON.parse(run.stdout);
  const warnings = result.warnings ?? [];
  for (const piece of [
    'mode was written "Dark", so it is saved as dark-only',
    'writes both "value" and "Value"; "value" is read ("0.5rem", not "pill")',
    'writes its field names in other letters',
    'names its thing under "setting", read as font',
    'was saved as a typed setting, read as text-size = 18px',
    'font was saved as "Poppins", read as poppins',
    'corners was saved as "0.5rem", read as 8px',
    'text-size was saved as "18px", read as 18',
    '--Color-Accent was saved as "--Color-Accent", read as --color-accent',
    '--color-accent was saved with mode "night", read as dark',
    'Color was saved as "Color", read as color',
    'color was saved on "Step-Label", read as step-label',
    'opacity was saved with only "yes", read as true',
    'opacity on card was saved with only, which changes nothing there',
    'headings "tight" was saved under weight, read as tracking',
  ]) {
    assert.ok(warnings.some(note => note.includes(piece)), `missing note ${piece}; got ${JSON.stringify(warnings)}`);
  }

  const stored = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
  assert.equal(stored.mode, 'dark-only');
  assert.deepEqual(stored.settings[0], {thing: 'corners', value: '8px', source: 'dial'});
  assert.deepEqual(stored.settings[1], {thing: 'font', value: 'poppins', source: 'dial'});
  assert.deepEqual(stored.settings[2], {thing: 'text-size', value: '18', source: 'dial'});
  assert.equal(stored.settings[3].thing, '--color-accent');
  assert.equal(stored.settings[3].mode, 'dark');
  assert.equal(stored.settings[4].thing, 'color');
  assert.equal(stored.settings[4].on, 'step-label');
  // Once the meaningless `only` is read away, the earlier card entry sits
  // where the later one does and is left out, as upstream readMeaninglessOnly.
  assert.deepEqual(stored.settings[5], {thing: 'opacity', value: '0.7', on: 'card', source: 'property'});
  assert.equal(stored.settings.length, 7);
  assert.equal(stored.settings.at(-1).axis, 'tracking');
});


test('a foreign app-copy file keeps the copy behind as appCopyStale, never a hard copy error', {timeout: 120_000}, t => {
  const cwd = fixture(t);
  const copyDir = path.join(cwd, 'src/themes/min');
  fs.mkdirSync(copyDir, {recursive: true});
  const foreign = path.join(copyDir, 'min.js');
  fs.writeFileSync(foreign, '// mine\n');

  const first = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(first.status, 0, first.stderr || first.stdout);
  const firstResult = JSON.parse(first.stdout);
  assert.match(firstResult.appCopyStale ?? '', /app copy in src\/themes\/min\/ was not updated/);
  assert.match(firstResult.appCopyStale ?? '', /never writes over your files/);
  assert.equal(fs.readFileSync(foreign, 'utf8'), '// mine\n');
  assert.equal(fs.existsSync(path.join(copyDir, 'minTheme.ts')), false, 'the whole copy write is withheld together');
  assert.equal(fs.existsSync(path.join(cwd, 'themes/min/min.settings.ts')), true, 'source build outputs still publish');

  const check = sync(cwd, ['--check', '--json']);
  assert.equal(check.status, 1, check.stderr || check.stdout);
  const checkResult = JSON.parse(check.stdout);
  assert.equal(checkResult.code, 'ERR_THEME_STALE');
  assert.match(checkResult.appCopyStale ?? '', /never writes over your files/);
  assert.equal(check.stderr.includes('ERR_THEME_COPY'), false);

  fs.rmSync(foreign);
  const repaired = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(repaired.status, 0, repaired.stderr || repaired.stdout);
  assert.equal(JSON.parse(repaired.stdout).appCopyStale, undefined);
  assert.equal(fs.existsSync(path.join(copyDir, 'minTheme.ts')), true, 'the next synchronization writes the copy');
});


test('reader normalization covers oracle token/property forms directly', () => {
  const read = readEditorSettingsAsMeant({mode: 'both', settings: [
    {thing: 'var(--color-info)', value: '#123456'},
    {thing: 'Background Color', value: 'rgb(1 2 3)', on: 'Card'},
    {thing: 'font', value: 'Open\tSans, sans-serif', source: 'dial'},
  ]});
  assert.equal(read.settings.settings[0].thing, '--color-info');
  assert.equal(read.settings.settings[0].source, 'token');
  assert.equal(read.settings.settings[1].thing, 'background-color');
  assert.equal(read.settings.settings[1].on, 'card');
  assert.equal(read.settings.settings[1].source, 'property');
  assert.ok(read.notes.some(note => note.includes('var(--color-info) was saved as "var(--color-info)", read as --color-info')));
  assert.ok(read.notes.some(note => note.includes('Background Color was saved as "Background Color", read as background-color')));
  // Negative font-whitespace finding pinned as reader behavior: the saved
  // value is not canonicalized into one space, even though build-time CSS
  // family reading collapses the run.
  assert.equal(read.settings.settings[2].value, 'Open\tSans, sans-serif');
});
