import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {decodeRefusalLine, decodeSuggestion as decodeOracleSuggestion, localCompileRows, localFirstLine} from '../theme-editor-oracle-harness.mjs';
import {syntroficEditorCommands} from '../theme-editor-command.mjs';

// The oracle's lines start `astryx experimental theme editor`; this editor
// prints the same lines as `syntrofic theme editor`, the one substitution.
const decodeSuggestion = (...args) => {
  const item = decodeOracleSuggestion(...args);
  return {...item, name: syntroficEditorCommands(item.name)};
};

// Refusal metadata against the pinned Astryx 0.7.17 editor
// (oracle-refusal-metadata.generated.json, made by
// scripts/theme-editor-oracle-refusal-metadata.mjs): every state-axis refusal
// of every direct part (79 explicit axes and the 213 COMMON_STATES-only
// parts, all nonempty combinations), every explicit group state union, and
// the committed spelling probes. A Vue compile refusal keeps its first line
// and carries the fixed refusal's metadata: `suggestions` as the set command
// shows them (after vetSuggestions), `refusal.code` and `refusal.suggestions`
// as checkSetting throws them.

const artifact = JSON.parse(fs.readFileSync(
  new URL('./oracle-refusal-metadata.generated.json', import.meta.url),
  'utf8',
));

// The tokens the fixed repairs name; a production compile reads Core's
// full token table.
const tokenDefaults = Object.fromEntries([
  '--color-accent-muted', '--focus-outline-color', '--focus-outline-width', '--focus-outline-style',
].map(token => [token, '']));

function refusalOf(row, options = {}) {
  try {
    localCompileRows([row], {tokenDefaults, typedInput: true, ...options});
  } catch (error) {
    return error;
  }
  return null;
}

test('every state-axis refusal carries the fixed code and suggestions, raw and vetted', {timeout: 60000}, () => {
  assert.equal(artifact.meta.schema, 'oracle-refusal-metadata-v1');
  assert.equal(artifact.meta.oracle, '@astryxdesign/cli 0.7.17');
  assert.equal(artifact.meta.refusals, 20921);
  assert.deepEqual(artifact.meta.families, {axis: 7821, common: 12270, group: 9, spelling: 821});

  const mismatches = [];
  let total = 0;
  let withSuggestions = 0;
  for (const record of artifact.records) {
    for (const [state, [line, code, raw, vetted]] of Object.entries(record.cases)) {
      total++;
      const [thing, value] = record.probe;
      const probed = {on: record.on, state, thing, value};
      const id = `${record.on} ${JSON.stringify(state)} ${thing}`;
      const error = refusalOf({source: 'property', ...probed});
      if (!error) {
        mismatches.push({id, issue: 'accepted'});
        continue;
      }
      const message = localFirstLine(error.message);
      if (message !== decodeRefusalLine(line, record.on, state)) {
        mismatches.push({id, issue: 'message', expected: decodeRefusalLine(line, record.on, state), actual: message});
        continue;
      }
      const expectRaw = raw.map(item => decodeSuggestion(item, 'probe', probed));
      const expectShown = (vetted ?? raw).map(item => decodeSuggestion(item, 'probe', probed));
      if (error.refusal?.code !== artifact.meta.codes[code]) {
        mismatches.push({id, issue: 'code', expected: artifact.meta.codes[code], actual: error.refusal?.code});
      } else if (JSON.stringify(error.refusal.suggestions) !== JSON.stringify(expectRaw)) {
        mismatches.push({id, issue: 'raw', expected: expectRaw, actual: error.refusal.suggestions});
      } else if (JSON.stringify(error.suggestions ?? []) !== JSON.stringify(expectShown)) {
        mismatches.push({id, issue: 'vetted', expected: expectShown.map(item => item.name), actual: (error.suggestions ?? []).map(item => item.name)});
      }
      if (expectShown.length) withSuggestions++;
    }
  }
  assert.equal(total, artifact.meta.refusals);
  assert.ok(withSuggestions > 20000);
  // Every state-axis refusal carries the fixed code and suggestions, raw
  // and vetted; the collapsible "open" opacity line the Vue compile once
  // dropped in vetting now stands, as the part takes opacity there.
  assert.deepEqual(mismatches.map(entry => `${entry.id} ${entry.issue}`), []);
});

test('refusal metadata rides on the compile error without changing its message or code', () => {
  const row = {source: 'property', on: 'text-input', state: 'hover,focus-visible', thing: 'box-shadow', value: 'none'};
  const error = refusalOf(row, {fail: message => Object.assign(new Error(message), {code: 'ERR_THEME_COPY'})});
  assert.equal(error.message,
    'themes/probe/probe.settings.json: settings[0]: "hover,focus-visible" names 2 states; --state takes one at a time.');
  assert.equal(error.code, 'ERR_THEME_COPY');
  assert.deepEqual(error.refusal, {
    code: 'ERR_THEME_UNKNOWN_STATE',
    suggestions: [
      {name: 'syntrofic theme editor set probe box-shadow none --on text-input --state hover', reason: 'do this instead'},
      {name: 'syntrofic theme editor set probe box-shadow none --on text-input --state focus-visible', reason: 'do this instead'},
      {name: 'hover', reason: 'did you mean'},
      {name: 'focus-visible', reason: 'did you mean'},
    ],
  });
  // As the set command shows it: the focus-visible line is followed to the
  // repair its own refusal offers on text-input.
  assert.deepEqual(error.suggestions.map(item => item.name), [
    'syntrofic theme editor set probe box-shadow none --on text-input --state hover',
    'syntrofic theme editor set probe box-shadow none --on text-input --state focus-within',
    'hover',
    'focus-visible',
  ]);
});

// Both rows below were probed through the pinned checkSetting and
// vetSuggestions: the lines are the oracle's, byte for byte.
test('scoped rows put their own when, mode and quoted values in the suggested lines', () => {
  const error = refusalOf({
    source: 'property', on: 'button', when: 'variant:primary+size:sm', state: 'nonsense', mode: 'dark',
    thing: 'background-color', value: 'rgb(1 2 3)',
  });
  assert.equal(error.refusal.code, 'ERR_THEME_UNKNOWN_STATE');
  assert.deepEqual(error.refusal.suggestions.map(item => item.name), [
    'syntrofic theme editor how button',
  ]);
  const painted = refusalOf({
    source: 'property', on: 'text-input', when: 'status:error+size:sm', state: 'disabled+readonly', mode: 'dark',
    thing: 'border-color', value: 'rgb(1 2 3)',
  });
  assert.deepEqual(painted.refusal.suggestions.map(item => item.name), [
    "syntrofic theme editor set probe border-color 'rgb(1 2 3)' --on text-input --when size:sm+status:error --state disabled --mode dark",
    "syntrofic theme editor set probe border-color 'rgb(1 2 3)' --on text-input --when size:sm+status:error --state readonly --mode dark",
  ]);
  // The fixed set takes each line as it is, so vetting keeps them.
  assert.deepEqual(painted.suggestions, painted.refusal.suggestions);
  assert.deepEqual(error.suggestions, error.refusal.suggestions);
});
