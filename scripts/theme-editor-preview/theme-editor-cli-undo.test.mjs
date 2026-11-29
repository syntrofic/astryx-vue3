// `syntrofic theme editor undo` against the pinned Astryx 0.7.17
// `astryx experimental theme editor undo`: the history file, each step
// back, the removal of one setting and every refusal, side by side.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {both, oracleAvailable, oracleProject, read, refusal, runLocal, runOracle, vueProject} from './theme-editor-cli-harness.mjs';
import {HISTORY_STEPS, readHistory} from '../theme-editor-undo.mjs';

const skip = !oracleAvailable && 'the pinned @astryxdesign/cli 0.7.17 is not installed in .reference';

/** The oracle's `set`, and the same settings and undo step saved and built here. */
async function setBoth(O, L, slug, thing, value) {
  const o = await runOracle(O, ['set', slug, thing, value]);
  assert.equal(o.status, 0, o.stderr);
  for (const f of [`${slug}.settings.json`, `${slug}.history.json`]) {
    fs.copyFileSync(path.join(O, 'themes', slug, f), path.join(L, 'themes', slug, f));
  }
  const built = await runLocal(L, ['compile', slug]);
  assert.equal(built.status, 0, built.stderr);
}

/** The steps of a history as compared: each step's settings, its build record aside. */
const steps = file => JSON.parse(fs.readFileSync(file, 'utf8')).map(x => {
  const {built: _built, ...rest} = JSON.parse(x);
  return rest;
});

const FIELDS = ['theme', 'action', 'undid', 'undone', 'next', 'settings', 'stepsLeft', 'changedTokens', 'changedPartTokens', 'problems', 'newProblems', 'preview', 'pictures', 'pictureProblem', 'notChecked', 'previewStale', 'sheetStale', 'see'];
const differing = (o, l, fields = FIELDS) => Object.fromEntries(fields.filter(k => JSON.stringify(o[k]) !== JSON.stringify(l[k])).map(k => [k, {oracle: o[k], local: l[k]}]));

test('undo steps back through the oracle\'s history, one change at a time', {skip, timeout: 900_000}, async t => {
  const O = oracleProject(t);
  const L = vueProject(t);
  const made = await both(O, L, ['new', 'brand']);
  assert.equal(made.local.status, 0, made.local.stderr);
  // Nothing to undo on a new theme, in JSON and as text.
  let r = await both(O, L, ['undo', 'brand', '--json']);
  assert.deepEqual(refusal(r.local.json), refusal(r.oracle.json));
  r = await both(O, L, ['undo', 'brand']);
  assert.equal(r.local.stderr, r.oracle.stderr);
  assert.equal(r.local.status, 1);

  await setBoth(O, L, 'brand', 'corners', 'pill');
  await setBoth(O, L, 'brand', 'accent', 'red');
  // show makes the sheet a later step back marks out of date.
  await both(O, L, ['show', 'brand']);
  for (const round of [1, 2]) {
    r = await both(O, L, ['undo', 'brand', '--json']);
    assert.equal(r.local.status, 0, r.local.stderr);
    assert.equal(r.local.json.type, 'themeEdit.undo');
    assert.deepEqual(differing(r.oracle.json.data, r.local.json.data), {}, `undo ${round}`);
    // The settings and the history after it are the oracle's.
    assert.equal(read(L, 'themes/brand/brand.settings.json'), read(O, 'themes/brand/brand.settings.json'));
    assert.deepEqual(steps(path.join(L, 'themes/brand/brand.history.json')), steps(path.join(O, 'themes/brand/brand.history.json')));
  }
  r = await both(O, L, ['undo', 'brand', '--json']);
  assert.deepEqual(refusal(r.local.json), refusal(r.oracle.json));

  // The removal of one setting, with what applies now.
  await setBoth(O, L, 'brand', 'accent', 'red');
  r = await both(O, L, ['undo', 'brand', 'accent', '--json']);
  assert.equal(r.local.status, 0, r.local.stderr);
  assert.deepEqual(differing(r.oracle.json.data, r.local.json.data, ['theme', 'action', 'setting', 'removed', 'now', 'replaced', 'was', 'notes', 'leftOut', 'parts', 'group', 'changedTokens', 'changedPartTokens', 'problems', 'newProblems', 'preview', 'pictures', 'pictureProblem', 'notChecked', 'previewStale', 'see']), {});
  assert.deepEqual(steps(path.join(L, 'themes/brand/brand.history.json')), steps(path.join(O, 'themes/brand/brand.history.json')));
  const text = await both(O, L, ['undo', 'brand', 'corners']);
  assert.equal(text.local.stdout.split('\n')[0], text.oracle.stdout.split('\n')[0]);
});

test('undo refuses as the oracle refuses', {skip, timeout: 600_000}, async t => {
  const O = oracleProject(t);
  const L = vueProject(t);
  await both(O, L, ['new', 'brand']);
  await both(O, L, ['new', 'other', '--like', 'neutral']);
  const mismatches = [];
  const check = async args => {
    const {oracle, local} = await both(O, L, [...args, '--json']);
    if (oracle.status !== local.status || JSON.stringify(refusal(oracle.json)) !== JSON.stringify(refusal(local.json))) {
      mismatches.push({args: args.join(' '), oracle: refusal(oracle.json), local: refusal(local.json) ?? local.stderr});
    }
  };
  for (const args of [
    ['undo', 'brand', 'accent'], ['undo', 'brand', '--on', 'card'], ['undo', 'brand', 'base'], ['undo', 'brand', 'mode'],
    ['undo', 'other', 'base'], ['undo', 'nosuch'], ['undo', 'brand', '--bogus'], ['undo', 'brand', 'corners', '--on', 'card'],
    ['undo', 'Brand'], ['undo'], ['undo', 'brand', '--only'],
  ]) await check(args);
  // A damaged history: named, with the way on.
  for (const dir of [O, L]) fs.writeFileSync(path.join(dir, 'themes/brand/brand.history.json'), 'not json');
  await check(['undo', 'brand']);
  assert.deepEqual(mismatches, []);
});

test('the undo history keeps the settings text before each change, oldest first, the last 80', () => {
  assert.equal(HISTORY_STEPS, 80);
  const dir = fs.mkdtempSync(path.join(process.env.TMPDIR ?? '/tmp', 'syntrofic-history-'));
  try {
    const file = path.join(dir, 't.history.json');
    assert.deepEqual(readHistory(file), {steps: [], dropped: 0});
    const step = s => `${JSON.stringify({name: 't', mode: 'both', settings: s, lifted: []}, null, 2)}\n`;
    fs.writeFileSync(file, JSON.stringify([step([]), 'damaged', step([{thing: 'corners', value: 'pill', source: 'dial'}])]));
    assert.deepEqual(readHistory(file), {steps: [step([{thing: 'corners', value: 'pill', source: 'dial'}])], dropped: 2});
    fs.writeFileSync(file, '{}');
    assert.deepEqual(readHistory(file), {steps: [], dropped: 1});
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});
