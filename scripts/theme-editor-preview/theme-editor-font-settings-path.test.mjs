// Focused settings-path font validation: the exported set-path judgment is
// applied to authored settings rows without moving that judgment into the
// compile-time CSS grammar readers.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {compileEditorSettings} from '../theme-editor-settings.mjs';
import {fontListInputProblem, readFontSettingValue} from '../theme-editor-font-dial.mjs';

function compile(rows, {folder = '/tmp/fontprobe'} = {}) {
  return compileEditorSettings({
    slug: 'fontprobe',
    binding: 'fontprobeTheme',
    folder,
    // Canonical saved files omit a no-base `like`; keeping it out here lets
    // these assertions isolate the row spelling each test is about.
    settings: {mode: 'both', settings: rows},
    needsSource: false,
    tokenDefaults: {
      '--font-family-body': '',
      '--font-family-heading': '',
      '--font-family-code': '',
    },
    baseTokens: {light: {}, dark: {}, components: {}},
    baseRawTokens: {},
    paletteInput: {},
    analyzeDeclarationValue: () => ({}),
    fail: message => new Error(message),
  });
}
function problem(rows) {
  try { compile(rows); } catch (error) { return error.message; }
  return null;
}

test('font dial rows use the exported set-path judgment with preset/system typo repairs', () => {
  assert.match(
    problem([{source: 'dial', thing: 'font', value: '700 Inter'}]),
    /settings\[0\]: "700 Inter" holds a weight where a family goes.*font takes the families \(Inter\)/,
  );
  assert.match(
    problem([{source: 'dial', thing: 'font', value: 'Segoe IU'}]),
    /"Segoe IU" is near a generic family or font the editor knows.*font takes the families \(segoe ui\)/,
  );
  assert.match(
    problem([{source: 'dial', thing: 'font', value: 'Helvetca'}]),
    /"Helvetca" is near a generic family or font the editor knows.*font takes the families \(helvetica\)/,
  );
});

test('font token rows use the same judgment but keep near-system unknowns as typed with human notes', () => {
  assert.match(
    problem([{source: 'token', thing: '--font-family-body', value: '700 Inter'}]),
    /--font-family-body takes the families \(Inter\)/,
  );
  const accepted = compile([{source: 'token', thing: '--font-family-body', value: 'Times New Romna'}]);
  assert.ok(accepted.compileNotes.some(note =>
    note.includes('"Times New Romna" is kept as typed') && note.includes('times new roman')));
  const apple = compile([{source: 'token', thing: '--font-family-body', value: 'Avenir Next'}]);
  assert.equal(apple.compileNotes.length, 0, 'the full static platform inventory knows Apple system families');
});

test('typed-input font persistence is canonical, while readAsMeant never rewrites saved font rows', () => {
  // Direct oracle probes of fixed CLI 0.7.17 themeEditSet: `Inter,` stores
  // `Inter`, `font-family: Inter, sans-serif;` stores `Inter, sans-serif`,
  // dial `Poppins,` stores `poppins`, and typed family-name whitespace runs
  // collapse (`Open\tSans` stores `Open Sans`). Those are input-persistence
  // rewrites, not readAsMeant rewrites of an already saved file.
  assert.equal(readFontSettingValue('Inter,'), 'Inter');
  assert.equal(readFontSettingValue('font-family: Inter, sans-serif;'), 'Inter, sans-serif');
  assert.equal(readFontSettingValue('Poppins,', {dial: true}), 'poppins');
  assert.equal(readFontSettingValue('Open\tSans, sans-serif'), 'Open Sans, sans-serif');
  assert.equal(readFontSettingValue('"Open  Sans", serif'), '"Open Sans", serif');
  // A hand-saved row is lineage input exactly as written: no canonicalSettings
  // rewrite and no reader note, even for wrapper/debris or whitespace. This is
  // the negative oracle distinction the earlier stale implementation missed.
  const trailing = compile([{source: 'token', thing: '--font-family-body', value: 'Inter,'}]);
  assert.equal(trailing.canonicalSettings, undefined);
  // The damaged pasted declaration is not silently built or rewritten either:
  // compile refuses it as a hand-edited invalid CSS value, as upstream's
  // stored-settings check does (the loader's isSafeValue gate runs before any
  // font reading: the delimiter makes it no CSS value at all). The repair is
  // the declaration's own family list, as the meant cascade reads it.
  assert.match(
    problem([{source: 'token', thing: '--font-family-body', value: 'font-family: Inter, sans-serif;'}]) ?? '',
    /settings\[0\]: "font-family: Inter, sans-serif;" cannot be a CSS value: it has a ; \{ \} < > or a newline.*Use "Inter, sans-serif"\./,
  );
  const whitespace = compile([{source: 'token', thing: '--font-family-body', value: 'Open\tSans, sans-serif'}]);
  assert.equal(whitespace.canonicalSettings, undefined);
  assert.equal(whitespace.compileNotes.some(note => note.includes('Open\tSans')), false);
});

test('copy debris is normalized for the set-path judgment itself, not for compile-path grammar ownership', () => {
  const notes = [];
  assert.equal(fontListInputProblem('font-family: Inter, sans-serif;', {notes}), null);
  assert.equal(fontListInputProblem('font: bold 16px Inter, serif;', {notes})?.why, undefined);
  // A pasted declaration whose remaining family list holds a weight is still
  // judged after the declaration/shorthand wrapper is removed.
  assert.match(
    fontListInputProblem('font-family: 700 Inter, sans-serif;', {notes})?.why ?? '',
    /holds a weight where a family goes/,
  );
});

test('partial reader state spelling emits the human note and the canonical rewrite the sync persists', () => {
  const accepted = compile([{
    source: 'property', thing: 'color', value: 'red', on: 'step-label', state: ':Hover',
  }]);
  assert.ok(accepted.compileNotes.some(note =>
    note.includes('color was saved with state ":Hover", read as hover')));
  assert.equal(accepted.canonicalSettings.settings[0].state, 'hover');
});

test('font knowledge is the static platform table only, never a scan of the build host', () => {
  // Oracle-fixed fact: upstream knownFamily is isSystemFamily (the static
  // SYSTEM_FONTS_BY_PLATFORM table), an open/preset family, or a resolvable
  // @fontsource package. It never probes the machine the build runs on, so a
  // family that exists only as a host-installed font file (Sitara ships with
  // macOS but is in no upstream table) is unknown to the editor everywhere.
  const notes = [];
  assert.equal(fontListInputProblem('Sitara', {notes}), null);
  // The note Sitara gets names sitka — a Windows family of the static table,
  // edit-distance two away — never anything read off the build host. That is
  // exactly what the oracle produces for the same input.
  assert.deepEqual(notes, [{name: 'Sitara', near: 'sitka'}]);
  // The static table knows the families the platforms ship, as written.
  assert.equal(fontListInputProblem('Avenir Next', {notes: []}), null);
  assert.equal(fontListInputProblem('Segoe UI Semibold', {notes: []}), null);
});

test('a family whose @fontsource package the project has installed is one the editor knows', t => {
  // Astryx 0.7.17 knownFamily: the editor knows a family when its
  // @fontsource package resolves from the project. Cabin is neither a
  // system family nor an editor preset, so only the installed package makes
  // `Cabin Bold` read as a family and a weight (a refusal) instead of an
  // unknown family kept as typed.
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'fontsource-probe-'));
  t.after(() => fs.rmSync(folder, {recursive: true, force: true}));
  const row = [{source: 'token', thing: '--font-family-body', value: 'Cabin Bold'}];
  const without = (() => { try { compile(row, {folder}); return null; } catch (error) { return error.message; } })();
  assert.equal(without, null, 'without the package the unknown family is kept as typed');
  fs.mkdirSync(path.join(folder, 'node_modules/@fontsource/cabin'), {recursive: true});
  fs.writeFileSync(path.join(folder, 'node_modules/@fontsource/cabin/package.json'), '{"name":"@fontsource/cabin","version":"5.0.0"}\n');
  const withPackage = (() => { try { compile(row, {folder}); return null; } catch (error) { return error.message; } })();
  assert.match(withPackage ?? '', /--font-family-body takes the families \(Cabin\)/);
});
