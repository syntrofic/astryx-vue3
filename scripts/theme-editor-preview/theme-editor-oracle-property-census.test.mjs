import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {comparePropertyCensus, ledgerOf, localOutcome} from '../theme-editor-oracle-harness.mjs';

// Property census / no-effect matrix against the pinned Astryx 0.7.17
// editor (oracle-property-census.generated.json, made by
// scripts/theme-editor-oracle-property-census.mjs): every theming target ×
// every property its census records (own, inside, line) and 41 common
// properties, at rest, with one valid value each. Verdict, first line and
// the compileTheme write shape are compared. The Vue compile accepts a
// curated property list per part where the fixed editor accepts any CSS
// property its no-effect checks do not refuse: those differences are the
// committed ledger (oracle-ledger.generated.json), so a fix or a regression
// is always seen.

const read = name => JSON.parse(fs.readFileSync(new URL(name, import.meta.url), 'utf8'));
const artifact = read('./oracle-property-census.generated.json');
const ledger = read('./oracle-ledger.generated.json');

test('property census matrix replays to exactly the committed ledger', {timeout: 120000}, () => {
  assert.equal(artifact.meta.schema, 'oracle-property-census-v1');
  assert.equal(artifact.meta.parts, 292);
  assert.equal(artifact.meta.cases, 13667);
  assert.deepEqual(artifact.meta.skippedProperties, []);
  const {matching, mismatches} = comparePropertyCensus(artifact, property => artifact.meta.values[property]);
  const actual = ledgerOf(mismatches);
  const expected = ledger.propertyCensus;
  for (const kind of new Set([...Object.keys(actual), ...Object.keys(expected)])) {
    const now = new Set(actual[kind] ?? []);
    const was = new Set(expected[kind] ?? []);
    const added = [...now].filter(id => !was.has(id));
    const gone = [...was].filter(id => !now.has(id));
    assert.deepEqual({kind, added: added.slice(0, 10), gone: gone.slice(0, 10)}, {kind, added: [], gone: []},
      `${kind}: ${added.length} new differences, ${gone.length} closed (run scripts/theme-editor-oracle-ledger.mjs after a fix)`);
  }
  assert.equal(matching, ledger.meta.propertyCensus.matching);
});

test('closed census cases stay closed: card shadow layers, inner text tokens, member fan-out', () => {
  const value = property => artifact.meta.values[property];
  const shape = (on, thing) => localOutcome({source: 'property', on, thing, value: value(thing)});
  assert.deepEqual(shape('card', 'box-shadow').components.card, {
    base: {boxShadow: 'var(--_card-ring,0 0 transparent), var(--_card-elevation,0 0 transparent), 0 1px 2px rgb(1 2 3)'},
  });
  assert.deepEqual(shape('selectable-card', 'box-shadow').components['selectable-card'], {base: {boxShadow: '0 1px 2px rgb(1 2 3)'}});
  assert.deepEqual(shape('dropdown-menu-item', 'color').components['dropdown-menu-item'], {
    base: {'--color-text-primary': 'rgb(1 2 3)', '--color-text-secondary': 'rgb(1 2 3)', color: 'rgb(1 2 3)'},
  });
  assert.deepEqual(shape('toast', 'color').components.toast, {
    base: {'--color-on-dark': 'rgb(1 2 3)', '--color-on-light': 'rgb(1 2 3)', '--color-text-primary': 'rgb(1 2 3)', color: 'rgb(1 2 3)'},
  });
  // A text input's corners spread to every input drawn alike at rest.
  assert.deepEqual(Object.keys(shape('text-input', 'border-radius').components).sort(), [
    'complex-selector', 'date-input', 'date-range-input', 'date-time-input', 'multi-selector', 'number-input',
    'selector', 'text-area', 'text-input', 'time-input', 'tokenizer', 'typeahead',
  ]);
  // A checkbox's fill is not a radio's, so it stays on the checkbox.
  assert.deepEqual(Object.keys(shape('checkbox-indicator', 'background-color').components), ['checkbox-indicator']);
});
