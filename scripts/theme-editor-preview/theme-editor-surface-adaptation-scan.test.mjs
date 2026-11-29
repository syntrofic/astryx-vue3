// Compile-chain provenance scans: the authored onDark/onLight surfaces and
// adaptation rule values of every layer above the generated settings are
// scanned as written — token keys and values, component shape, pseudo and
// style keys, and property values — never the resolved blocks, which mix
// the settings' and the base's machine-written content in.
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
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'syntrofic-theme-editor-surface-scan-'));
  t.after(() => fs.rmSync(cwd, {recursive: true, force: true}));
  fs.mkdirSync(path.join(cwd, 'themes/min'), {recursive: true});
  fs.mkdirSync(path.join(cwd, 'src'), {recursive: true});
  fs.mkdirSync(path.join(cwd, 'node_modules/@syntrofic'), {recursive: true});
  fs.symlinkSync(path.join(repo, 'packages/core'), path.join(cwd, 'node_modules/@syntrofic/core'), 'dir');
  fs.symlinkSync(fs.realpathSync(path.join(repo, 'node_modules/vue')), path.join(cwd, 'node_modules/vue'), 'dir');
  return cwd;
}

function writeSettings(cwd, rows = [{source: 'token', thing: '--color-accent', value: '#005fcc'}]) {
  fs.writeFileSync(path.join(cwd, 'themes/min/min.settings.json'), `${JSON.stringify({
    like: 'none',
    mode: 'both',
    settings: rows,
  }, null, 2)}\n`);
}

function sync(cwd, args) {
  return spawnSync(process.execPath, [syncScript, 'min', ...args], {cwd, encoding: 'utf8', timeout: 120_000});
}

function publish(cwd) {
  const result = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result;
}

function compile(cwd) {
  return sync(cwd, ['--compile', '--from-settings', '--json']);
}

// The refusal text a failed compile prints: `--json` wraps the error as a
// JSON record on stderr, so read its message field when it is one.
function problemText(result) {
  try {
    const parsed = JSON.parse(result.stderr);
    if (parsed && typeof parsed.message === 'string') return parsed.message;
  } catch {
    // Not JSON: the text is the message as printed.
  }
  return result.stderr;
}

function writeTheme(cwd, body) {
  fs.writeFileSync(path.join(cwd, 'themes/min/min.theme.ts'), body);
}

const prelude = `import {defineTheme} from '@syntrofic/core/theme';
import {minSettings} from './min.settings';
`;
const epilogue = `export {colorModes} from './min.settings';
`;

test('authored surface token values are judged as written, not only their keys', {timeout: 240_000}, t => {
  const cwd = fixture(t);
  writeSettings(cwd);
  publish(cwd);
  const themeFile = path.join(cwd, 'themes/min/min.theme.ts');

  // A color verdict in an onDark surface token: value validation never ran
  // on the resolved surface, because its machine-written mixture could not
  // be separated. The authored shape can.
  writeTheme(cwd, `${prelude}export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  onDark: {tokens: {'--color-accent': 'not-a-color'}},
});
${epilogue}`);
  const badColor = compile(cwd);
  assert.equal(badColor.status, 1, badColor.stderr || badColor.stdout);
  assert.match(problemText(badColor), /--color-accent is a color; "not-a-color" is not one/);
  assert.match(problemText(badColor), /\(onDark\.tokens\)/);
  assert.match(problemText(badColor), /min\.theme\.ts \(line 6\)/);

  // A [light, dark] pair on a size token in a surface is the same refusal
  // the page tokens carry.
  writeTheme(cwd, `${prelude}export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  onLight: {tokens: {'--spacing-4': ['8px', '9px']}},
});
${epilogue}`);
  const pair = compile(cwd);
  assert.equal(pair.status, 1, pair.stderr || pair.stdout);
  assert.match(problemText(pair), /--spacing-4 a \[light, dark\] pair, but only colors differ by mode/);
  assert.match(problemText(pair), /\(onLight\.tokens\)/);

  // A private variable in a surface is the author's own write now, not the
  // compiler's machine output: the full refusal applies.
  writeTheme(cwd, `${prelude}export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  onDark: {tokens: {'--_private-x': '4px'}},
});
${epilogue}`);
  const privateVar = compile(cwd);
  assert.equal(privateVar.status, 1, privateVar.stderr || privateVar.stdout);
  assert.match(problemText(privateVar), /--_private-x is a private variable \(--_\*\), which Core sets itself/);

  // Negative control: valid surface values compile, including a color pair
  // on a color token and a var() read of a design token.
  writeTheme(cwd, `${prelude}export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  onDark: {tokens: {
    '--color-accent': ['#ffffff', '#000000'],
    '--color-text-primary': 'var(--color-on-dark)',
  }},
});
${epilogue}`);
  const valid = compile(cwd);
  assert.equal(valid.status, 0, valid.stderr || valid.stdout);
});

test('authored surface component blocks are scanned for shape, keys and values', {timeout: 240_000}, t => {
  const cwd = fixture(t);
  writeSettings(cwd);
  publish(cwd);

  // A pseudo-class typo inside a surface component block.
  writeTheme(cwd, `${prelude}export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  onDark: {components: {card: {base: {':hvoer': {color: 'red'}}}}},
});
${epilogue}`);
  const pseudo = compile(cwd);
  assert.equal(pseudo.status, 1, pseudo.stderr || pseudo.stdout);
  assert.match(problemText(pseudo), /:hvoer is no pseudo-class a browser knows/);
  assert.match(problemText(pseudo), /\(onDark\.components\.card\.base\)/);

  // A bare number a property does not take, inside a surface block.
  writeTheme(cwd, `${prelude}export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  onLight: {components: {card: {base: {width: 8}}}},
});
${epilogue}`);
  const number = compile(cwd);
  assert.equal(number.status, 1, number.stderr || number.stdout);
  assert.match(problemText(number), /gives width the number 8/);
  assert.match(problemText(number), /\(onLight\.components\.card\.base\)/);

  // A var() that reads nothing in the surface scope.
  writeTheme(cwd, `${prelude}export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  onDark: {components: {card: {base: {width: 'var(--surf-nowhere)'}}}},
});
${epilogue}`);
  const nowhere = compile(cwd);
  assert.equal(nowhere.status, 1, nowhere.stderr || nowhere.stdout);
  assert.match(problemText(nowhere), /--surf-nowhere is not a design token, so var\(--surf-nowhere\) would read nothing/);

  // Negative control: a var() reading a custom property the surface itself
  // sets resolves in the surface scope, and valid surface blocks compile.
  writeTheme(cwd, `${prelude}export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  onDark: {
    tokens: {'--surf-x': '4px'},
    components: {card: {base: {width: 'var(--surf-x)', ':hover': {color: '#fff'}}}},
  },
});
${epilogue}`);
  const scoped = compile(cwd);
  assert.equal(scoped.status, 0, scoped.stderr || scoped.stdout);
});

test('adaptation rule values are scanned as authored blocks, per rule', {timeout: 240_000}, t => {
  const cwd = fixture(t);
  writeSettings(cwd);
  publish(cwd);

  // A token typo inside an adaptation rule: the resolved-rule scan never
  // reached these, because a resolved rule carries no `value`.
  writeTheme(cwd, `${prelude}export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  adaptations: {rules: [{
    when: {width: {from: 'sm'}},
    value: {tokens: {'--spacign-4': '8px'}},
  }]},
});
${epilogue}`);
  const typo = compile(cwd);
  assert.equal(typo.status, 1, typo.stderr || typo.stdout);
  assert.match(problemText(typo), /--spacign-4.{1,3}is not a design token.*did you mean --spacing-4\?/);
  assert.match(problemText(typo), /\(adaptations\.rules\.0\.value\.tokens\)/);
  assert.match(problemText(typo), /min\.theme\.ts \(line 8\)/);

  // A value verdict inside an adaptation rule's tokens.
  writeTheme(cwd, `${prelude}export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  adaptations: {rules: [{
    when: {pointer: 'coarse'},
    value: {tokens: {'--spacing-4': 'red'}},
  }]},
});
${epilogue}`);
  const value = compile(cwd);
  assert.equal(value.status, 1, value.stderr || value.stdout);
  assert.match(problemText(value), /--spacing-4 is a size; "red" is not one/);
  assert.match(problemText(value), /\(adaptations\.rules\.0\.value\.tokens\)/);

  // A component property value inside an adaptation rule: a var() that
  // reads nothing. (A bare number never reaches the scan — Core's own
  // concrete-leaf check refuses it while the rule resolves, which the
  // build surfaces as Core's refusal.)
  writeTheme(cwd, `${prelude}export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  adaptations: {rules: [{
    when: {pointer: 'coarse'},
    value: {components: {button: {base: {width: 'var(--adapt-nowhere)'}}}},
  }]},
});
${epilogue}`);
  const componentValue = compile(cwd);
  assert.equal(componentValue.status, 1, componentValue.stderr || componentValue.stdout);
  assert.match(problemText(componentValue), /--adapt-nowhere is not a design token, so var\(--adapt-nowhere\) would read nothing/);
  assert.match(problemText(componentValue), /\(adaptations\.rules\.0\.value\.components\.button\.base\)/);

  // A pseudo typo inside an adaptation rule's component block.
  writeTheme(cwd, `${prelude}export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  adaptations: {rules: [{
    when: {pointer: 'coarse'},
    value: {components: {button: {base: {':hvoer': {color: 'red'}}}}},
  }]},
});
${epilogue}`);
  const pseudo = compile(cwd);
  assert.equal(pseudo.status, 1, pseudo.stderr || pseudo.stdout);
  assert.match(problemText(pseudo), /:hvoer is no pseudo-class a browser knows/);

  // The second rule is the one scanned when the first is clean.
  writeTheme(cwd, `${prelude}export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  adaptations: {rules: [
    {when: {pointer: 'coarse'}, value: {tokens: {'--color-accent': '#ff0000'}}},
    {when: {pointer: 'fine'}, value: {tokens: {'--spacign-4': '8px'}}},
  ]},
});
${epilogue}`);
  const second = compile(cwd);
  assert.equal(second.status, 1, second.stderr || second.stdout);
  assert.match(problemText(second), /\(adaptations\.rules\.1\.value\.tokens\)/);

  // Negative control: valid adaptation content compiles, and a root helper
  // a var() reads inside the rule's component value reads in scope.
  writeTheme(cwd, `${prelude}export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  adaptations: {rules: [{
    when: {width: {from: 'sm', below: 'lg'}, pointer: 'fine'},
    value: {
      tokens: {'--color-accent': '#ff0000', '--adapt-size': '14px'},
      components: {button: {base: {paddingInline: '12px', width: 'var(--adapt-size)'}}},
    },
  }]},
});
${epilogue}`);
  const valid = compile(cwd);
  assert.equal(valid.status, 0, valid.stderr || valid.stdout);
});

test('intermediate authored layers attribute surface and adaptation problems to their own writes', {timeout: 240_000}, t => {
  const cwd = fixture(t);
  writeSettings(cwd);
  publish(cwd);

  // The typo sits in the middle layer's surface, written at line 4 of the
  // file; the exported layer is clean. The scan walks every authored layer.
  writeTheme(cwd, `${prelude}const minMiddle = defineTheme({
  extends: minSettings,
  name: 'min-middle',
  onDark: {tokens: {'--spacign-8': '8px'}},
});
export const minTheme = defineTheme({
  extends: minMiddle,
  name: 'min',
  onDark: {tokens: {'--color-accent': '#fff'}},
});
${epilogue}`);
  const middle = compile(cwd);
  assert.equal(middle.status, 1, middle.stderr || middle.stdout);
  assert.match(problemText(middle), /did you mean --spacing-8\?/);
  assert.match(problemText(middle), /\(onDark\.tokens\)/);
  assert.match(problemText(middle), /min\.theme\.ts \(line 6\)/);

  // Negative control: the same chain with clean surfaces compiles, so the
  // middle layer's valid writes are accepted as written.
  writeTheme(cwd, `${prelude}const minMiddle = defineTheme({
  extends: minSettings,
  name: 'min-middle',
  onDark: {tokens: {'--spacing-8': '8px'}},
  adaptations: {rules: [{when: {pointer: 'coarse'}, value: {tokens: {'--color-accent': '#101010'}}}]},
});
export const minTheme = defineTheme({
  extends: minMiddle,
  name: 'min',
  onDark: {tokens: {'--color-accent': '#fff'}},
});
${epilogue}`);
  const clean = compile(cwd);
  assert.equal(clean.status, 0, clean.stderr || clean.stdout);
});

test('machine-written settings surfaces and adaptations are never scanned as authored writes', {timeout: 240_000}, t => {
  const cwd = fixture(t);
  // Settings rows that make the generated module write component values and
  // adaptation rules of its own; the exported theme extends them and adds
  // nothing. None of the machine content may produce a refusal.
  writeSettings(cwd, [
    {source: 'token', thing: '--color-accent', value: '#005fcc'},
    {source: 'token', thing: '--font-family-body', value: 'Inter, sans-serif'},
    {source: 'property', on: 'button', when: 'variant:primary', state: 'hover', thing: 'background-color', value: '#102030'},
    {source: 'property', on: 'step-label', state: 'hover', thing: 'color', value: 'rgb(7 8 9)'},
  ]);
  const result = compile(cwd);
  assert.equal(result.status, 0, result.stderr || result.stdout);

  // A theme that authors nothing at all beyond the settings linkage still
  // compiles once the settings module exists: no authored shape, no scan.
  writeTheme(cwd, `${prelude}export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
});
${epilogue}`);
  const bare = compile(cwd);
  assert.equal(bare.status, 0, bare.stderr || bare.stdout);
});
