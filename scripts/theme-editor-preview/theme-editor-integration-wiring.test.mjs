import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {compileEditorSettings} from '../theme-editor-settings.mjs';

const repo = fileURLToPath(new URL('../..', import.meta.url));
const syncScript = path.join(repo, 'scripts/sync-theme-editor.mjs');

function compileRows(rows) {
  const tokenDefaults = {
    '--size-element-sm': '28px',
    '--size-element-md': '32px',
    '--size-element-lg': '36px',
  };
  return compileEditorSettings({
    slug: 'wireprobe',
    binding: 'wireprobeTheme',
    folder: '/tmp/wireprobe',
    settings: {like: 'none', mode: 'both', settings: rows},
    needsSource: false,
    tokenDefaults,
    baseTokens: {light: tokenDefaults, dark: {}, components: {}},
    baseRawTokens: {},
    paletteTools: {PALETTE_DIALS: []},
    paletteInput: {},
    analyzeDeclarationValue: () => ({}),
    fail: message => new Error(message),
  });
}

function compileProblem(rows) {
  try {
    compileRows(rows);
  } catch (error) {
    return error.message;
  }
  return null;
}

test('scoped input control heights accept the oracle sibling default and generate corrections', () => {
  const result = compileRows([
    {source: 'dial', thing: 'spacing', value: 'spacious'},
    {source: 'token', thing: '--size-element-sm', value: '30px', on: 'text-input', when: 'status:error+size:sm'},
    {source: 'token', thing: '--size-element-md', value: '33px', on: 'text-input', when: 'size:sm'},
  ]);
  const source = [...result.files.values()][0];
  const scoped = /"size:sm": \{(?<body>[\s\S]*?)\n      \}/.exec(source)?.groups?.body ?? '';
  assert.match(scoped, /"--size-element-md": "33px"/);
  assert.match(scoped, /"--size-element-sm": "28px"/);
  assert.match(scoped, /"--size-element-lg": "45px"/);

  // The row's input conjunction order is canonicalized before inference,
  // and its exact small height anchors the generated siblings in that scope.
  const compound = /"size:sm\+status:error": \{(?<body>[\s\S]*?)\n      \}/.exec(source)?.groups?.body ?? '';
  assert.match(compound, /"--size-element-sm": "30px"/);
  assert.match(compound, /"--size-element-md": "40px"/);
  assert.match(compound, /"--size-element-lg": "45px"/);

  // The oracle still refuses the large input height in the small scope: only
  // the small/default dynamic input-row heights are indistinguishable there.
  assert.match(
    compileProblem([{source: 'token', thing: '--size-element-lg', value: '38px', on: 'text-input', when: 'size:sm'}]),
    /text-input size:sm does not read --size-element-lg/,
  );
});

function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'syntrofic-theme-editor-wiring-'));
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

function sync(cwd) {
  return spawnSync(process.execPath, [syncScript, 'min', '--compile', '--from-settings', '--json'], {cwd, encoding: 'utf8'});
}

test('end-to-end palette compile tracks provenance and surfaces color repair commands', t => {
  const cwd = fixture(t);
  writeSettings(cwd, [
    {source: 'dial', thing: 'accent', value: '#ffff99'},
    {source: 'dial', thing: 'vibrancy', value: '80'},
  ]);
  const first = sync(cwd);
  assert.equal(first.status, 0, first.stderr);
  const firstResult = JSON.parse(first.stdout);
  const failure = firstResult.colorProblems?.find(({problem}) => problem.includes('pick a darker accent'));
  assert(failure, 'the pale accent produces a structured contrast failure');
  assert.equal(failure.fix, 'syntrofic theme editor set min accent \'#8f8f56\'');

  const firstReceipt = JSON.parse(fs.readFileSync(path.join(cwd, 'themes/min/.syntrofic-theme-build.json'), 'utf8'));
  assert.equal(firstReceipt.paletteVibrancy, 80);
  assert.deepEqual(firstReceipt.paletteSeeds, {accent: '#ffff99'});
  assert.equal(firstReceipt.paletteMode, 'both');

  // The second compile recognizes the first config as editor-written, so
  // replacing its seed is not reported as a hand-edit conflict. Removing the
  // vibrancy setting also removes the vibrancy the editor wrote before.
  writeSettings(cwd, [{source: 'dial', thing: 'accent', value: '#0000ff'}]);
  const second = sync(cwd);
  assert.equal(second.status, 0, second.stderr);
  const secondResult = JSON.parse(second.stdout);
  assert.equal(secondResult.warnings.some(note => note.includes('the accent seed #ffff99 there is replaced')), false);
  const secondConfig = JSON.parse(fs.readFileSync(path.join(cwd, 'themes/min/palette.config.json'), 'utf8'));
  assert.equal(Object.hasOwn(secondConfig, 'vibrancy'), false);

  // A hand-edited seed is distinguished through the receipt hash and the
  // previous seed. A hand-written vibrancy names the exact command that
  // makes it a setting.
  const configFile = path.join(cwd, 'themes/min/palette.config.json');
  const hand = JSON.parse(fs.readFileSync(configFile, 'utf8'));
  hand.vibrancy = 65;
  hand.families[0].seed = '#123456';
  fs.writeFileSync(configFile, `${JSON.stringify(hand, null, 2)}\n`);
  const third = sync(cwd);
  assert.equal(third.status, 0, third.stderr);
  const thirdResult = JSON.parse(third.stdout);
  assert(thirdResult.warnings.includes(
    'themes/min/palette.config.json: the accent seed #123456 there is replaced by your accent setting, #0000ff',
  ));
  assert(thirdResult.warnings.includes(
    'themes/min/palette.config.json keeps the vibrancy 65 written there by hand; syntrofic theme editor set min vibrancy 65 makes it a setting',
  ));
});
