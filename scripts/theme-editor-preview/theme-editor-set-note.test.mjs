// The token-set result note (editorTokenSetNote in
// scripts/theme-editor-property-checks.mjs) replayed against the pinned
// oracle bytes, fast: set-note-oracle-probe.generated.json holds the Astryx
// 0.7.17 setting object (its own key order, the note as its last key) and
// notes array per probe case. The replay parses each probe command into the
// setting row, computes the note over the pinned oracle census and token
// tables, and compares byte for byte — the note string itself, its presence
// or absence, and the result setting's key order. No oracle run, no
// compile.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {editorTokenSetNote, oraclePropertyChecksInput, oracleTokenNoteTables} from '../theme-editor-property-checks.mjs';

const preview = fileURLToPath(new URL('.', import.meta.url));

/** The setting row as the pipeline builds it for one probe command, in the saved key order (scope flags in their fixed order). */
function rowFromArgs(args) {
  const [, , thing, value, ...rest] = args;
  const row = {thing, value, source: 'token'};
  for (const flag of ['on', 'when', 'state', 'mode']) {
    const at = rest.indexOf(`--${flag}`);
    if (at >= 0) row[flag] = rest[at + 1];
  }
  if (rest.includes('--only')) row.only = true;
  return row;
}

test('the token-set note replays the pinned oracle matrix byte for byte', () => {
  const input = oraclePropertyChecksInput();
  const tables = oracleTokenNoteTables();
  const pin = JSON.parse(readFileSync(join(preview, 'set-note-oracle-probe.generated.json'), 'utf8'));
  const mismatches = [];
  let compared = 0;
  let refusals = 0;
  let outOfScope = 0;
  for (const record of pin.records) {
    const [sub, , thing] = record.args;
    if (sub !== 'set' || !String(thing).startsWith('--')) {
      outOfScope++;
      continue;
    }
    if (!record.setting) {
      // The oracle refused these; verdict parity is the compile pipeline's,
      // not the note engine's.
      refusals++;
      continue;
    }
    compared++;
    const row = rowFromArgs(record.args);
    const note = editorTokenSetNote(input, row, {slug: 'brand', like: record.theme ?? null, tables});
    const oracleHasNote = Object.hasOwn(record.setting, 'note');
    const oracleNote = oracleHasNote ? record.setting.note : null;
    if (note !== oracleNote) {
      mismatches.push({label: record.label, oracle: oracleNote, local: note});
      continue;
    }
    // The result setting's key order: the row's own keys in construction
    // order, the note last (Astryx 0.7.17 OUTPUT_ONLY_KEYS print order).
    const resultSetting = note ? {...row, note} : row;
    const oracleKeys = Object.keys(record.setting);
    const localKeys = Object.keys(resultSetting);
    if (JSON.stringify(localKeys) !== JSON.stringify(oracleKeys)) {
      mismatches.push({label: record.label, keys: {oracle: oracleKeys, local: localKeys}});
    }
    // The notes array carries the note exactly once when nothing else
    // speaks (the clean-change cases of the matrix).
    if (record.notes && oracleHasNote && record.notes.length === 1 && record.notes[0] !== note) {
      mismatches.push({label: record.label, notes: record.notes, note});
    }
  }
  assert.ok(compared >= 30, `the matrix holds enough accepted token cases (compared ${compared}, refusals ${refusals}, out of scope ${outOfScope})`);
  assert.deepEqual(mismatches, []);
});

test('the whole-theme arms spell the pinned oracle chains', () => {
  const input = oraclePropertyChecksInput();
  const tables = oracleTokenNoteTables();
  const pin = JSON.parse(readFileSync(join(preview, 'set-note-oracle-probe.generated.json'), 'utf8'));
  const wholeTheme = pin.records.filter(r => r.args[0] === 'set' && String(r.args[2]).startsWith('--') && !r.args.includes('--on') && r.setting);
  assert.ok(wholeTheme.length >= 8, 'the matrix holds the whole-theme cases');
  const mismatches = [];
  for (const record of wholeTheme) {
    const row = rowFromArgs(record.args);
    const note = editorTokenSetNote(input, row, {slug: 'brand', like: record.theme ?? null, tables});
    const oracleNote = Object.hasOwn(record.setting, 'note') ? record.setting.note : null;
    if (note !== oracleNote) mismatches.push({label: record.label, oracle: oracleNote, local: note});
  }
  assert.deepEqual(mismatches, []);
});
