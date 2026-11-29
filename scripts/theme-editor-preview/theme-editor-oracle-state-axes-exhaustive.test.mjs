import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import {compileEditorSettings} from '../theme-editor-settings.mjs';
import {shapeDigest} from '../theme-editor-oracle-harness.mjs';
import {editorCheckTypedSetting} from '../theme-editor-set.mjs';

// Exhaustive replay of the generated pinned-Astryx oracle artifact. The
// powerset section covers every nonempty combination of the fixed state axis
// for all 79 parts whose axis goes beyond COMMON_STATES: 12,785 compile
// verdicts, exact refusal first-lines, canonical state keys, reflected keys,
// and chained pseudo selectors. The spelling section adds 1,054 bounded
// per-part spelling/canonicalization/invalid-state probes. See
// oracle-state-axes.generated.json for generation metadata and exclusions.
//
// A box-shadow probe in a pure hover or active state writes the ringed
// sets' focus looks beside the keyed block (the fixed compile's
// withRingStates, over the ring rules the census holds for the part), so
// its write shape is more than the one key and pseudo the artifact's
// summary names. Those cases compare the whole write shape's digest with
// the oracle compile's, pinned in oracle-state-axes-shapes.generated.json.

const artifact = JSON.parse(fs.readFileSync(
  new URL('./oracle-state-axes.generated.json', import.meta.url),
  'utf8',
));

const shapes = JSON.parse(fs.readFileSync(
  new URL('./oracle-state-axes-shapes.generated.json', import.meta.url),
  'utf8',
));

function compileRows(rows) {
  return compileEditorSettings({
    slug: 'oraclestateaxes',
    binding: 'oraclestateaxesTheme',
    folder: '/tmp/oraclestateaxes',
    settings: {like: 'none', mode: 'both', settings: rows},
    needsSource: false,
    tokenDefaults: {},
    baseTokens: {light: {}, dark: {}, components: {}},
    baseRawTokens: {},
    paletteInput: {},
    analyzeDeclarationValue: () => ({}),
    fail: message => new Error(message),
    // The artifact probes the fixed checkSetting's typed-input surface:
    // raw whitespace in --state is part of the verdict. Production stored
    // settings compiles leave this false and use the loader-canonical row.
    typedInput: true,
  });
}

function compiledComponents(row) {
  const source = [...compileRows([row]).files.values()][0];
  const body = source.slice(
    source.indexOf('defineTheme(') + 'defineTheme('.length,
    source.indexOf(');\nexport const colorModes'),
  );
  return JSON.parse(JSON.stringify(vm.runInNewContext(`(${body})`).components));
}

function extractShape(blocks) {
  if (!blocks) return {missing: true};
  const keys = Object.keys(blocks);
  if (keys.length !== 1) return {error: `keys:${keys.join('|')}`};
  const key = keys[0];
  const block = blocks[key];
  const innerKeys = Object.keys(block);
  const pseudos = innerKeys.filter(name => name.startsWith(':'));
  const nonpseudo = innerKeys.filter(name => !name.startsWith(':'));
  // One state block holding declarations only. A color probe also writes the
  // text tokens the part's inner elements read (innerTextTokens), beside the
  // color, in the same block.
  const declarations = style => Object.keys(style).length > 0 &&
    Object.values(style).every(value => typeof value === 'string');
  if (pseudos.length === 1 && nonpseudo.length === 0 && declarations(block[pseudos[0]])) {
    return {key, pseudo: pseudos[0]};
  }
  if (pseudos.length === 0 && declarations(block)) return {key, pseudo: null};
  return {error: `block:${innerKeys.join('|')}`};
}

function compileOutcome(row) {
  try {
    const components = compiledComponents(row);
    return {accepted: true, shape: extractShape(components[row.on]), digest: shapeDigest(components)};
  } catch (error) {
    const firstLine = String(error.message).split('\n')[0]
      .replace(/^themes\/[^/]+\/[^/]+\.settings\.json: settings\[0\]: /, '')
      .replace(/ Nothing was changed\.?$/, '');
    return {accepted: false, message: firstLine};
  }
}

function probeRow(part, state, probe) {
  return {source: 'property', on: part, state, thing: probe[0], value: probe[1]};
}

function mismatchText(entries) {
  return entries.slice(0, 12).map(entry => JSON.stringify(entry)).join('\n');
}

test('oracle state-axis powersets match verdicts, refusal messages, keys, and pseudos exhaustively', {timeout: 30000}, () => {
  assert.equal(artifact.meta.schema, 'oracle-state-axes-v1');
  assert.equal(artifact.meta.oracle, '@astryxdesign/cli 0.7.17');
  assert.equal(artifact.meta.powersetCases, 12785);
  assert.equal(Object.keys(artifact.parts).length, 79);

  const mismatches = [];
  let total = 0;
  let accepted = 0;
  let refused = 0;

  for (const [part, record] of Object.entries(artifact.parts)) {
    for (const [state, expected] of Object.entries(record.cases)) {
      total++;
      const actual = compileOutcome(probeRow(part, state, record.probe));
      if (expected.a) {
        accepted++;
        if (!actual.accepted) {
          mismatches.push({part, state, expected: 'accept', actual: `refuse: ${actual.message}`});
          continue;
        }
        const pinned = shapes.digests[part]?.[state];
        if (pinned != null) {
          if (actual.digest !== pinned) {
            mismatches.push({part, state, expected: `shape digest ${pinned}`, actual: `shape digest ${actual.digest}`});
          }
          continue;
        }
        if (actual.shape.missing || actual.shape.error
          || actual.shape.key !== expected.k
          || (actual.shape.pseudo ?? null) !== (expected.p ?? null)) {
          mismatches.push({part, state, expected: {k: expected.k, p: expected.p ?? null}, actual: actual.shape});
        }
      } else {
        refused++;
        if (actual.accepted) {
          mismatches.push({part, state, expected: `refuse: ${expected.m}`, actual: `accept: ${JSON.stringify(actual.shape)}`});
        } else if (actual.message !== expected.m) {
          mismatches.push({part, state, expected: expected.m, actual: actual.message});
        }
      }
    }
  }

  assert.equal(total, artifact.meta.powersetCases);
  assert.equal(accepted, artifact.meta.acceptedPowersetCases);
  assert.equal(refused, artifact.meta.refusedPowersetCases);
  assert.equal(mismatches.length, 0, `${mismatches.length} powerset mismatches:\n${mismatchText(mismatches)}`);
});

test('oracle state spelling, canonicalization, negation, and invalid-state probes match', {timeout: 10000}, () => {
  assert.equal(artifact.spelling.length, artifact.meta.spellingCases);
  assert.equal(artifact.meta.whitespaceSeparatorCases, 79);
  assert.equal(artifact.meta.excludedWhitespaceSeparatorCases, undefined);

  const mismatches = [];
  for (const expected of artifact.spelling) {
    const record = artifact.parts[expected.part];
    const actual = compileOutcome(probeRow(expected.part, expected.state, record.probe));
    if (expected.a) {
      const canonical = record.cases[expected.c];
      if (!canonical?.a) {
        mismatches.push({part: expected.part, state: expected.state, note: expected.note, issue: `missing accepted powerset case ${expected.c}`});
        continue;
      }
      if (!actual.accepted) {
        mismatches.push({part: expected.part, state: expected.state, note: expected.note, expected: `accept as ${expected.c}`, actual: `refuse: ${actual.message}`});
        continue;
      }
      const pinned = shapes.digests[expected.part]?.[expected.c];
      if (pinned != null) {
        if (actual.digest !== pinned) {
          mismatches.push({part: expected.part, state: expected.state, note: expected.note, canonical: expected.c, expected: `shape digest ${pinned}`, actual: `shape digest ${actual.digest}`});
        }
        continue;
      }
      if (actual.shape.missing || actual.shape.error
        || actual.shape.key !== canonical.k
        || (actual.shape.pseudo ?? null) !== (canonical.p ?? null)) {
        mismatches.push({
          part: expected.part,
          state: expected.state,
          note: expected.note,
          canonical: expected.c,
          expected: {k: canonical.k, p: canonical.p ?? null},
          actual: actual.shape,
        });
      }
    } else {
      if (actual.accepted) {
        mismatches.push({part: expected.part, state: expected.state, note: expected.note, expected: `refuse: ${expected.m}`, actual: `accept: ${JSON.stringify(actual.shape)}`});
      } else if (actual.message !== expected.m) {
        mismatches.push({part: expected.part, state: expected.state, note: expected.note, expected: expected.m, actual: actual.message});
      }
    }
  }

  assert.equal(mismatches.length, 0, `${mismatches.length} spelling mismatches:\n${mismatchText(mismatches)}`);
});

test('typed input keeps raw whitespace for the verdict but saves canonical state spelling', () => {
  let refusal;
  try {
    editorCheckTypedSetting('opacity', '0.5', {slug: 'probe', data: {settings: []}, on: 'button', state: 'hover  focus-visible'});
  } catch (error) {
    refusal = error;
  }
  assert.equal(refusal.message, '"hover  focus-visible" names 2 states; --state takes one at a time. Nothing was changed.');
  assert.equal(refusal.code, 'ERR_THEME_UNKNOWN_STATE');
  assert.deepEqual(refusal.refusal.suggestions, [
    {name: 'syntrofic theme editor set probe opacity 0.5 --on button --state hover', reason: 'do this instead'},
    {name: 'syntrofic theme editor set probe opacity 0.5 --on button --state focus-visible', reason: 'do this instead'},
    {name: 'hover', reason: 'did you mean'},
    {name: 'focus-visible', reason: 'did you mean'},
  ]);
  const accepted = editorCheckTypedSetting('opacity', '0.5', {slug: 'probe', data: {settings: []}, on: 'button', state: 'focus visible'});
  assert.equal(accepted.state, 'focus-visible');
});

test('a stored settings row canonicalizes whitespace before its own stored-row verdict', () => {
  try {
    compileEditorSettings({
      slug: 'oraclestateaxes', binding: 'oraclestateaxesTheme', folder: '/tmp/oraclestateaxes',
      settings: {like: 'none', mode: 'both', settings: [{source: 'property', on: 'button', state: 'hover focus-visible', thing: 'opacity', value: '0.5'}]},
      needsSource: false, tokenDefaults: {}, baseTokens: {light: {}, dark: {}, components: {}}, baseRawTokens: {},
      paletteInput: {}, analyzeDeclarationValue: () => ({}), fail: message => new Error(message),
    });
    assert.fail('the stored row is refused');
  } catch (error) {
    assert.match(error.message, /"hover-focus-visible" is not a state of button\./);
    assert.equal(error.message.includes('"hover focus-visible" names 2 states'), false);
  }
});
