import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {compareStateWhenMode, ledgerOf, localCompileRows} from '../theme-editor-oracle-harness.mjs';

// State × --when × --mode and explicit-group / auto-spread member fan-out
// write shapes against the pinned Astryx 0.7.17 editor
// (oracle-state-when-mode.generated.json, made by
// scripts/theme-editor-oracle-state-when-mode.mjs): 29,897 cases, every
// variant condition of every part with variant props (plus a two-prop, an
// unknown-value and an unknown-prop condition) × a state sample × three
// modes, every group condition × group state sample × three modes × seven
// properties, and every inputs/checks member × eleven properties × states ×
// mode × only. Verdict, first line and the compileTheme write shape (parts
// written and digest) are compared; the remaining differences are the
// committed ledger (oracle-ledger.generated.json).

const read = name => JSON.parse(fs.readFileSync(new URL(name, import.meta.url), 'utf8'));
const artifact = read('./oracle-state-when-mode.generated.json');
const ledger = read('./oracle-ledger.generated.json');

test('state x when x mode matrix replays to exactly the committed ledger', {timeout: 120000}, () => {
  assert.equal(artifact.meta.schema, 'oracle-state-when-mode-v1');
  assert.equal(artifact.meta.oracle, '@astryxdesign/cli 0.7.17');
  assert.equal(artifact.meta.cases, 29897);
  assert.deepEqual(artifact.meta.families, {direct: 19026, group: 8319, member: 2552});
  const {matching, mismatches} = compareStateWhenMode(artifact);
  const actual = ledgerOf(mismatches);
  const expected = ledger.stateWhenMode;
  for (const kind of new Set([...Object.keys(actual), ...Object.keys(expected)])) {
    const now = new Set(actual[kind] ?? []);
    const was = new Set(expected[kind] ?? []);
    const added = [...now].filter(id => !was.has(id));
    const gone = [...was].filter(id => !now.has(id));
    assert.deepEqual({kind, added: added.slice(0, 10), gone: gone.slice(0, 10)}, {kind, added: [], gone: []},
      `${kind}: ${added.length} new differences, ${gone.length} closed (run scripts/theme-editor-oracle-ledger.mjs after a fix)`);
  }
  assert.equal(matching, ledger.meta.stateWhenMode.matching);
  assert.equal(matching, 29897);
  // The Vue compile never takes a case the fixed editor refuses here.
  assert.equal(actual['verdict:oracle-refuses'], undefined);
});

function problem(row) {
  try {
    localCompileRows([row]);
  } catch (error) {
    return error;
  }
  return null;
}

test('a part condition is read before its state, with the fixed wording and metadata', () => {
  const error = problem({source: 'property', on: 'button', thing: 'background-color', value: 'red', when: 'size:xl', state: 'nonsense'});
  assert.equal(error.message, 'themes/probe/probe.settings.json: settings[0]: button has no size "xl". size is one of: sm, md, lg.');
  assert.equal(error.refusal.code, 'ERR_THEME_UNKNOWN_VARIANT');
  assert.deepEqual(error.refusal.suggestions.map(item => item.name), ['syntrofic theme editor how button']);
  const prop = problem({source: 'property', on: 'badge', thing: 'opacity', value: '0.5', when: 'tone:loud'});
  assert.equal(prop.message, 'themes/probe/probe.settings.json: settings[0]: badge has no prop "tone". It has: variant.');
  const group = problem({source: 'property', on: 'containers', thing: 'background-color', value: 'red', when: 'tone:x'});
  assert.equal(group.message, 'themes/probe/probe.settings.json: settings[0]: No member of the containers group has tone:x.');
});

test('mode on a value that is no plain color is refused as the fixed editor words it', () => {
  assert.equal(problem({source: 'property', on: 'card', thing: 'border-width', value: '3px', mode: 'dark'}).message,
    'themes/probe/probe.settings.json: settings[0]: --mode works on plain colors; border-width is not a color, so it is set for both modes.');
  assert.deepEqual(problem({source: 'property', on: 'card', thing: 'border-width', value: '3px', mode: 'dark'}).refusal.suggestions, [{
    name: 'syntrofic theme editor set probe border-width 3px --on card',
    reason: 'do this instead: both modes',
  }]);
  assert.match(problem({source: 'property', on: 'inputs', thing: 'box-shadow', value: '0 1px 2px red', mode: 'dark'}).message,
    /--mode takes a plain color; box-shadow mixes a color with sizes, so --mode cannot hold it\./);
});
