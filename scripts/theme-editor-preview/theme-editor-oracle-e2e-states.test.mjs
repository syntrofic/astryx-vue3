import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {editorSavedStateRead} from '../theme-editor-component-settings.mjs';
import {localOutcome, readEditorSettingsAsMeant, shapeDigest} from '../theme-editor-oracle-harness.mjs';

// End-to-end replay of raw state spellings saved in a settings file, against
// the pinned Astryx 0.7.17 editor (oracle-e2e-states.generated.json, made by
// scripts/theme-editor-oracle-e2e-states.mjs). Every one of the 292 oracle
// targets is probed with whitespace, tab, underscore, colon, comma, slash,
// amp and `and` separated pairs, a triple, spaced and title-cased words of
// its multi-word states, its camelCase own states as saved, and a padded
// single. The fixed editor's saved path is: loadTheme (readEntryWords) ->
// readSavedStates -> storedProblems -> show refusal, or compileTheme.

const artifact = JSON.parse(fs.readFileSync(
  new URL('./oracle-e2e-states.generated.json', import.meta.url),
  'utf8',
));

// Texts are indexes into one table; decode a case's texts once.
const text = index => artifact.strings[index];
for (const entry of artifact.cases) {
  if (typeof entry.saved.message === 'number') entry.saved.message = text(entry.saved.message);
  if (entry.saved.notes) entry.saved.notes = entry.saved.notes.map(text);
  if (entry.saved.why) entry.saved.why = entry.saved.why.map(text);
  if (entry.check && typeof entry.check.m === 'number') entry.check.m = text(entry.check.m);
}

const STATE_NAME = /^[a-z][a-zA-Z-]*(\+[a-z][a-zA-Z-]*)*$/;
const COMMON_STATES = ['hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled'];

const rowOf = entry => ({source: 'property', on: entry.part, state: entry.state, thing: entry.probe[0], value: entry.probe[1]});
const idOf = entry => `${entry.part} ${JSON.stringify(entry.state)}`;
const statePart = row => readEditorSettingsAsMeant({like: 'none', mode: 'both', settings: [row]}).settings.settings[0].state;

// The state reader the fixed editor applies to a saved entry, written out
// independently of the Vue loader and checked against the oracle here (the
// Vue loader then has to agree with both): readEntryWords rewrites case, colons and
// CSS words with a note; a saved text that is no state name is put in its
// words silently and read by the census half (readSavedStates), which names
// the part and the spelling as saved in its note.
function fixedStateReader(row) {
  const notes = [];
  let state = row.state;
  let saved = null;
  const read = String(state).split(/\s*\+\s*/).map(piece => piece.trim()
    .replace(/^:+/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase()).join('+');
  if (read !== state) {
    if (COMMON_STATES.includes(read) || read === state.trim().replace(/^:+/, '').toLowerCase()) {
      notes.push(`${row.thing} was saved with state ${JSON.stringify(state)}, read as ${read}`);
      state = read;
    } else if (!STATE_NAME.test(state)) {
      saved = state;
      state = read;
    }
  }
  const loaderState = state;
  const own = editorSavedStateRead(row.on, state);
  const was = saved ?? state;
  if (own && !(own === state && was === state)) {
    notes.push(`${row.thing} on ${row.on} was saved with state ${JSON.stringify(was)}, read as ${own}`);
    state = own;
  }
  return {loaderState, readState: state, notes};
}

test('saved raw state spellings: verdicts and refusal first lines match the fixed editor end to end', {timeout: 60000}, () => {
  assert.equal(artifact.meta.schema, 'oracle-e2e-states-v1');
  assert.equal(artifact.meta.oracle, '@astryxdesign/cli 0.7.17');
  assert.equal(artifact.meta.parts, 292);
  assert.equal(artifact.cases.length, artifact.meta.cases);
  assert.equal(artifact.meta.cases, 5263);

  const mismatches = [];
  let refused = 0;
  let loadRefused = 0;
  for (const entry of artifact.cases) {
    const local = localOutcome(rowOf(entry), {typedInput: false});
    if (local.accepted === Boolean(entry.saved.refused)) {
      mismatches.push({id: idOf(entry), expected: entry.saved.refused ? `refuse: ${entry.saved.message}` : 'accept',
        actual: local.accepted ? 'accept' : `refuse: ${local.message}`});
      continue;
    }
    if (local.accepted) continue;
    refused++;
    if (entry.saved.loaded === false) loadRefused++;
    // The Vue compile reports a saved row with the set-time check of the
    // state the loader read; the fixed show wraps the same verdict in its
    // saved-settings refusal (or, for a text that is no state name, refuses
    // the file as it loads).
    if (local.message !== entry.check.m) {
      mismatches.push({id: idOf(entry), expected: entry.check.m, actual: local.message});
    }
  }
  assert.equal(refused, artifact.meta.savedRefused);
  assert.equal(loadRefused, 1168);
  assert.equal(mismatches.length, 0, mismatches.slice(0, 12).map(entry => JSON.stringify(entry)).join('\n'));
});

test('the fixed saved-path refusal names the loaded state or carries the same set-time check', () => {
  let scope = 0;
  let same = 0;
  for (const entry of artifact.cases.filter(item => item.saved.refused && item.saved.loaded)) {
    assert.equal(entry.saved.why.length, 1, idOf(entry));
    const [why] = entry.saved.why;
    // storedProblems refuses a state that is no state of the part by name;
    // any other state refusal is the set-time check itself, the line the
    // Vue compile reports.
    if (why === `"${entry.saved.loaderState}" is not a state of ${entry.part}`) {
      scope++;
      assert.ok(entry.check.m.startsWith(`"${entry.saved.loaderState}" is not a state of ${entry.part}`) ||
        !entry.check.m.startsWith('"'), idOf(entry));
    } else {
      same++;
      assert.equal(why, entry.check.m, idOf(entry));
    }
    assert.equal(entry.saved.code, 'ERR_THEME_INVALID');
    assert.ok(entry.saved.message.startsWith('themes/probe/probe.settings.json: '), idOf(entry));
  }
  assert.equal(scope, 2336);
  assert.equal(same, 855);
});

test('the Vue loader reads the same state as the fixed loader on every case', () => {
  const differences = [];
  for (const entry of artifact.cases) {
    const local = statePart(rowOf(entry));
    if (local !== entry.saved.loaderState) differences.push({id: idOf(entry), note: entry.note, local, oracle: entry.saved.loaderState});
  }
  // Including a part's own camelCase state as saved (toggle-button's
  // isPressed), which the fixed readEntryWords keeps as written.
  assert.deepEqual(differences, []);
});

test('accepted saved spellings write the fixed build shape', {timeout: 30000}, () => {
  const shapes = [];
  for (const entry of artifact.cases.filter(item => !item.saved.refused)) {
    const local = localOutcome(rowOf(entry), {typedInput: false});
    assert.ok(local.accepted, idOf(entry));
    if (shapeDigest(local.components) !== entry.saved.shape.h) {
      shapes.push(idOf(entry));
    }
  }
  assert.deepEqual(shapes, []);
});

test('loader notes and persisted spellings match the fixed two-stage state reader', {timeout: 30000}, () => {
  let checked = 0;
  const differences = [];
  for (const entry of artifact.cases.filter(item => item.saved.loaded)) {
    const row = rowOf(entry);
    // The reader written out above reproduces every oracle loader reading,
    // census reading and note, independently of the Vue loader.
    const proposed = fixedStateReader(row);
    assert.equal(proposed.loaderState, entry.saved.loaderState, idOf(entry));
    assert.equal(proposed.readState, entry.saved.readState, idOf(entry));
    assert.deepEqual(proposed.notes, entry.saved.notes, idOf(entry));
    if (entry.saved.refused) continue;
    checked++;
    const local = localOutcome(row, {typedInput: false});
    const notes = local.notes.filter(note => / was saved with state /.test(note));
    if (JSON.stringify(notes) !== JSON.stringify(entry.saved.notes)) {
      differences.push({id: idOf(entry), issue: 'notes', local: notes, oracle: entry.saved.notes});
    }
    // The spelling the next write saves (canonical settings), else as read.
    const persisted = local.canonical?.settings?.[0]?.state ?? statePart(row);
    if (persisted !== entry.saved.readState) {
      differences.push({id: idOf(entry), issue: 'persisted', local: persisted, oracle: entry.saved.readState});
    }
  }
  assert.equal(checked, artifact.meta.savedAccepted);
  assert.deepEqual(differences, []);
});
