// Replay of the saved-settings reader oracle (oracle-reader.generated.json,
// made by scripts/theme-editor-oracle-reader.mjs from the pinned Astryx
// 0.7.17 readAsMeant). Every case is checked for the object as read, the
// notes word for word and in order, and what a second reading still reads.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {readerCases} from '../theme-editor-oracle-reader.mjs';
import {localOutcome} from '../theme-editor-oracle-harness.mjs';
import {readEditorSettingsAsMeant} from '../theme-editor-settings.mjs';

const artifact = JSON.parse(fs.readFileSync(new URL('./oracle-reader.generated.json', import.meta.url), 'utf8'));

// A setting's `note` is what the command that made it said, never part of
// the file (Astryx 0.7.17 savedForm); the Vue reader returns the file form.
function savedForm(data) {
  if (!data || !Array.isArray(data.settings)) return data;
  return {...data, settings: data.settings.map(row => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return row;
    const {note, ...rest} = row;
    return rest;
  })};
}

// The local adaptations the artifact records beside the oracle reading.
// The two saved color-pair cases were an adaptation only while this editor
// had no typed `set` reading of its own: now that the pair reading lives
// in typed input exactly as the oracle has it, the saved rows read as the
// oracle reads them and replay in the main loop. The adaptations that stay
// are the syntrofic-registry base readings.
const PAIR_IDS = new Set([
  'local-adaptation:{"mode":"both","settings":[{"thing":"background-color","value":"red, blue","on":"card","source":"property"}]}',
  'local-adaptation:{"mode":"both","settings":[{"thing":"color","value":"light: red; dark: blue","on":"card"}]}',
]);
const adaptations = new Set(artifact.cases.filter(entry => entry.category === 'local-adaptation' && !PAIR_IDS.has(entry.id)).map(entry => entry.id));

test('the artifact is the pinned oracle over the generator cases', () => {
  assert.equal(artifact.meta.schema, 'oracle-reader-v1');
  assert.equal(artifact.meta.oracle, '@astryxdesign/cli 0.7.17');
  assert.equal(artifact.meta.commit, '0b48882df9c0bf8e49c8f7306737b6972c8dcd15');
  assert.equal(artifact.meta.cases, artifact.cases.length);
  assert.ok(artifact.cases.length >= 1351, `${artifact.cases.length} cases`);
  assert.equal(artifact.cases.filter(entry => entry.error).length, 0);
  // The generator's cases are pure: the committed artifact is exactly them.
  const cases = readerCases();
  assert.deepEqual(artifact.cases.map(entry => entry.id), cases.map(entry => entry.id));
  assert.deepEqual(artifact.cases.map(entry => entry.input), JSON.parse(JSON.stringify(cases.map(entry => entry.input))));
  for (const category of ['top', 'top-mode', 'top-like', 'lifted', 'fields', 'typed-string', 'typed-object', 'swapped', 'dial-name',
    'property-name', 'token-name', 'entry-mode', 'entry-state', 'entry-on', 'entry-only', 'only-place', 'only-shadow', 'entry-source',
    'dial-value', 'headings', 'held-twin', 'sample', 'sample-pair']) {
    assert.ok(artifact.meta.categories[category] > 0, category);
  }
});

test('every saved form reads as the fixed reader reads it, notes word for word and in order', () => {
  const mismatches = [];
  let checked = 0;
  for (const entry of artifact.cases) {
    if (adaptations.has(entry.id)) continue;
    checked++;
    const local = readEditorSettingsAsMeant(entry.input);
    const settings = JSON.stringify(local.settings) === JSON.stringify(savedForm(entry.read));
    const notes = JSON.stringify(local.notes) === JSON.stringify(entry.notes);
    if (!settings || !notes) {
      mismatches.push({id: entry.id, ...(settings ? {} : {oracle: savedForm(entry.read), local: local.settings}),
        ...(notes ? {} : {oracleNotes: entry.notes, localNotes: local.notes})});
    }
  }
  assert.ok(checked >= 1347);
  assert.deepEqual(mismatches.slice(0, 5), []);
  assert.equal(mismatches.length, 0);
});

test('a second reading of what was read matches the fixed reader too', () => {
  const mismatches = [];
  for (const entry of artifact.cases) {
    if (adaptations.has(entry.id)) continue;
    const once = readEditorSettingsAsMeant(entry.input).settings;
    const twice = readEditorSettingsAsMeant(once);
    const expected = savedForm(entry.again.read ?? entry.read);
    if (JSON.stringify(twice.settings) !== JSON.stringify(expected) || JSON.stringify(twice.notes) !== JSON.stringify(entry.again.notes)) {
      mismatches.push(entry.id);
    }
  }
  assert.deepEqual(mismatches, []);
  // The fixed reader is not a fixed point in a few places, and neither is
  // this one: an unread field is said on every reading, and a source in
  // other letters is read before a name it guarded.
  assert.equal(artifact.cases.filter(entry => entry.again.read || entry.again.notes.length).length, 11);
});

test('the oracle notes the task names are among the replayed readings', () => {
  const notesOf = id => artifact.cases.find(entry => entry.id === id)?.notes ?? [];
  const all = artifact.cases.flatMap(entry => entry.notes);
  for (const note of [
    'corners writes both "value" and "Value"; "value" is read ("0.5rem", not "pill")',
    'corners was saved as "0.5rem", read as 8px',
    'headings "tight" was saved under weight, read as tracking',
    'accent writes both "thing" and "setting"; "thing" is read ("accent", not "red")',
    '{"setting":"accent","value":"red"} names its thing under "setting", read as accent',
    'opacity on card :hover [dark only] was saved with only, which changes nothing there (card is styled on its own already; only inputs and checks spread to their group), so it is read as without it; the next change saves it so',
    'opacity = 0.5 on card sits where a later entry of the same setting does, read without only, and that later one is the one that shows; the earlier one is left out',
    'the settings file writes the base as "base", read as like',
    'the settings file has "modes", a field the editor does not read (it reads "mode"), so it is not used',
    'lifted was "text", not a list of text; the build writes it again',
    'red = accent was saved the other way round, read as accent = red',
    'opacity was saved with source "Dial", read as dial',
  ]) assert.ok(all.includes(note), note);
  // An entry's mode is read by the one mode reader only: `drak` is left
  // for the check to name, with no note, while the file's mode reads a typo
  // of a mode value.
  assert.deepEqual(notesOf('entry-mode:{"mode":"both","settings":[{"thing":"--color-accent","value":"#123456","source":"token","mode":"drak"}]}'), []);
  assert.deepEqual(notesOf('top-mode:{"mode":"dark-onyl","settings":[]}'), ['mode was written "dark-onyl", so it is saved as dark-only']);
  // A saved font value keeps its copy debris: typed-input persistence is no
  // reading of the saved file.
  const font = artifact.cases.find(entry => entry.id === 'dial-value:{"mode":"both","settings":[{"thing":"font","value":"Inter,"}]}');
  assert.equal(font.read.settings[0].value, 'Inter,');
  assert.equal(readEditorSettingsAsMeant(font.input).settings.settings[0].value, 'Inter,');
});

test('local adaptations differ from the oracle exactly as documented', () => {
  const byId = id => artifact.cases.find(entry => entry.id === id);
  // The two saved color-pair cases read exactly as the oracle reads them:
  // two bare colors are a light-dark() pair to typed `set` input only
  // (theme-editor-set.mjs editorTypedInputReading), never to the saved-row
  // reading, so the artifact's oracle reading is the local reading and
  // both cases replay in the main loop above. The oracle's saved reading
  // keeps the text; so does this one.
  const pair = byId('local-adaptation:{"mode":"both","settings":[{"thing":"background-color","value":"red, blue","on":"card","source":"property"}]}');
  assert.equal(pair.read.settings[0].value, 'red, blue');
  const local = readEditorSettingsAsMeant(pair.input);
  assert.equal(local.settings.settings[0].value, 'red, blue');
  assert.deepEqual(local.notes, pair.notes);
  const labeled = byId('local-adaptation:{"mode":"both","settings":[{"thing":"color","value":"light: red; dark: blue","on":"card"}]}');
  assert.deepEqual(readEditorSettingsAsMeant(labeled.input).notes, labeled.notes);
  // The local package name of a built-in base reads as that base; the
  // oracle reads its last path part the same way.
  const pkg = byId('local-adaptation:{"mode":"both","like":"@syntrofic/theme-stone","settings":[]}');
  assert.deepEqual(readEditorSettingsAsMeant(pkg.input).settings, savedForm(pkg.read));
  assert.deepEqual(readEditorSettingsAsMeant(pkg.input).notes, pkg.notes);
  // An editor theme the app registered is a base when the caller names it;
  // without it the reading is the oracle's (no built-in theme: none again).
  const registered = byId('local-adaptation:{"mode":"both","like":"brand","settings":[]}');
  assert.deepEqual(readEditorSettingsAsMeant(registered.input).settings, savedForm(registered.read));
  assert.deepEqual(readEditorSettingsAsMeant(registered.input).notes, ['base was not a built-in theme, so it is none again']);
  assert.deepEqual(readEditorSettingsAsMeant(registered.input, {bases: ['brand']}), {
    settings: {mode: 'both', like: 'brand', settings: []}, notes: [], entryNotes: [], fieldNotes: [],
  });
  assert.equal(readEditorSettingsAsMeant({mode: 'both', like: 'Brand', settings: []}, {bases: ['brand']}).settings.like, 'brand');
});

test('the reader returns a copy: the input object is never changed', () => {
  for (const entry of artifact.cases.slice(0, 200)) {
    const input = JSON.parse(JSON.stringify(entry.input));
    readEditorSettingsAsMeant(input);
    assert.deepEqual(input, JSON.parse(JSON.stringify(entry.input)), entry.id);
  }
});

test('the census half reads a saved state as the part spelling, its notes before the mode notes', () => {
  // Astryx 0.7.17 loads (readEntryWords), then readSavedStates appends its
  // notes, then readFields: a saved text that is no state name is put in its
  // words silently and the census half names the part and the spelling.
  // (The oracle-e2e-states artifact records this very reading for the
  // toggle-button probe, box-shadow none.)
  const silent = localOutcome([{thing: 'box-shadow', value: 'none', on: 'toggle-button', state: 'is pressed'}], {mode: 'Dark'});
  assert.ok(silent.accepted, silent.message);
  assert.deepEqual(silent.notes.filter(note => /was saved|mode was written/.test(note)), [
    'box-shadow was saved with no source, read as property',
    'box-shadow on toggle-button was saved with state "is pressed", read as isPressed',
    'mode was written "Dark", so it is saved as dark-only',
  ]);
  assert.equal(silent.canonical.settings[0].state, 'isPressed');
  assert.equal(silent.canonical.mode, 'dark-only');
  // A state name as written (the part's own camel spelling) is kept and
  // needs no note.
  const own = localOutcome([{source: 'property', thing: 'box-shadow', value: 'none', on: 'toggle-button', state: 'isPressed'}]);
  assert.ok(own.accepted, own.message);
  assert.equal(own.notes.some(note => / was saved with state /.test(note)), false);
  // (The canonical file only drops `like: "none"`, the word for no base.)
  assert.deepEqual(own.canonical, {mode: 'both', settings: [{source: 'property', thing: 'box-shadow', value: 'none', on: 'toggle-button', state: 'isPressed'}]});
  // A CSS state in other letters is the reader's note alone.
  const common = localOutcome([{source: 'property', thing: 'opacity', value: '0.5', on: 'card', state: ':Hover'}]);
  assert.deepEqual(common.notes.filter(note => / was saved with state /.test(note)), ['opacity was saved with state ":Hover", read as hover']);
  assert.equal(common.canonical.settings[0].state, 'hover');
});
