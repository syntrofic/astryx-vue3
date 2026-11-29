import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {editorComponentVariableNames} from '../theme-editor-component-settings.mjs';
import {editorMathKindOfValue} from '../theme-editor-calc-validation.mjs';
import {editorColorValueProblem} from '../theme-editor-css-color.mjs';
import {fontListSetRefusal} from '../theme-editor-font-dial.mjs';
import {editorTypedInputReading} from '../theme-editor-set.mjs';
import {
  editorDeclarationProblem,
  editorRepairReads,
  editorTokenType,
  editorValueProblem,
  editorVariableProblem,
} from '../theme-editor-value-validation.mjs';

// Replay of oracle-property-grammar.generated.json, the systematic property ×
// value matrix probed through the pinned Astryx 0.7.17 `theme editor set`.
// The local chain is the same compile-stage chain as the oracle-values replay:
// the typed-input reading first, then declaration boundaries, unresolved
// var()s, font-list arms, color routing, and the property value verdict. Both
// the refusal first line and the vetted repair must be exact.

const artifact = JSON.parse(fs.readFileSync(new URL('./oracle-property-grammar.generated.json', import.meta.url), 'utf8'));
const {tokenDefaults} = artifact;
const tokenTypes = Object.fromEntries(Object.keys(tokenDefaults).map(token => [token, editorTokenType(token)]));

const variableKinds = {};
for (let pass = 0; pass < 4; pass++) {
  let resolved = 0;
  for (const [token, concrete] of Object.entries(tokenDefaults)) {
    if (variableKinds[token]) continue;
    const reference = typeof concrete === 'string' ? /^\s*var\(\s*(--[\w-]+)\s*\)\s*$/.exec(concrete) : null;
    const kind = editorMathKindOfValue(concrete, variableKinds) ?? (reference ? variableKinds[reference[1]] : undefined);
    if (kind) {
      variableKinds[token] = kind;
      resolved++;
    }
  }
  if (!resolved) break;
}

// The compile's own routing: which part properties take the color verdict
// instead of the value verdict, read from theme-editor-settings.mjs itself.
const settingsSource = fs.readFileSync(new URL('../theme-editor-settings.mjs', import.meta.url), 'utf8');
const routing = name => new RegExp(new RegExp(`^const ${name} = \\/(.+)\\/;$`, 'm').exec(settingsSource)[1]);
const colorProperty = routing('colorProperty');

const {analyzeDeclarationValue} = await import('../../packages/core/src/theme/declarationBoundary.ts');

function decodeLine(line, thing, value) {
  return line.split('§t').join(thing).split('"§v"').join(`"${value}"`);
}

function splitRepair(message) {
  const match = / Use ("(?:[^"\\]|\\.)*")\.$/.exec(message);
  return match
    ? {line: message.slice(0, match.index), repair: JSON.parse(match[1])}
    : {line: message, repair: null};
}

function typedRefusal(refusal) {
  return refusal.repair != null ? `${refusal.line} Use ${JSON.stringify(refusal.repair)}.` : refusal.line;
}

function makeVet(thing, on, depth = 0) {
  return fixed => depth >= 1 ? true : outcomeOf(thing, fixed, on, depth + 1) == null;
}

function verdictChain(thing, value, on, depth) {
  // checkOne's missing-argument refusal comes before value safety and the
  // property grammar. The typed reader can normalize punctuation-only input
  // (`,` in particular) to an empty value.
  if (String(value).trim() === '') return `Give a value for ${thing}.`;
  const malformed = editorDeclarationProblem(value, analyzeDeclarationValue);
  if (malformed) return malformed;
  const vet = makeVet(thing, on, depth);
  const unresolved = editorVariableProblem(value, tokenDefaults, {
    reads: editorComponentVariableNames(on),
    vet,
  });
  if (unresolved) return unresolved;
  if (thing === 'font-family' && !/\b(?:var|env)\(/i.test(value)) {
    // The font judgment's line and repair are separate channels, as the
    // oracle carries them; typedRefusal folds them back into the one string
    // splitRepair reads them out of.
    const refusal = fontListSetRefusal(thing, value, {presets: false, resolves: () => false, fontMustHaves: true, notes: []});
    if (refusal) return typedRefusal(refusal);
  }
  const property = thing.replace(/[A-Z]/g, character => `-${character.toLowerCase()}`);
  return colorProperty.test(property)
    ? editorColorValueProblem(thing, value, {token: false, tokenTypes})
    : editorValueProblem('property', thing, value, {variableKinds, tokenTypes});
}

function outcomeOf(thing, typed, on, depth = 0) {
  const read = depth === 0
    ? editorTypedInputReading(thing, typed, {themeMode: 'both', on})
    : {thing, value: typed};
  if (read.refusal) {
    const {line, repair} = read.refusal;
    if (repair != null && outcomeOf(read.thing ?? thing, repair, on, 1) != null) return line;
    return typedRefusal(read.refusal);
  }
  return verdictChain(read.thing ?? thing, read.value, on, depth);
}

function replay() {
  const mismatches = [];
  let total = 0;
  let matching = 0;
  for (const group of artifact.groups) {
    for (const [family, value, encoded, repair] of group.cases) {
      total++;
      const local = outcomeOf(group.p, value, artifact.meta.part);
      const expected = encoded === 0 ? null : decodeLine(encoded, group.p, value);
      let got = local == null ? null : splitRepair(local);
      // The fixed command then runs its carryTyped gate over the value as
      // originally typed, not only the normalized value the property checker
      // saw. This is what withholds content's quoted repair from
      // `4px; color: red`: `"4px"` is the whole normalized value, but only
      // part of the pasted text. The line is also followed through the same
      // verdict chain, as the fixed command's working-lines gate follows it.
      if (got?.repair != null && (
        outcomeOf(group.p, got.repair, artifact.meta.part, 1) != null ||
        !editorRepairReads({offered: got.repair, typed: value, thing: group.p})
      )) {
        got = {...got, repair: null};
      }
      const id = `${artifact.meta.families[family] ?? family} ${group.p} ${JSON.stringify(value)}`;
      const entry = {id, property: group.p, family, value, expected, repair: repair ?? null, got};
      if (expected == null && got == null) {
        matching++;
        continue;
      }
      if (expected == null) mismatches.push({...entry, kind: 'oracle-accepts'});
      else if (got == null) mismatches.push({...entry, kind: 'oracle-refuses'});
      else if (got.line !== expected) mismatches.push({...entry, kind: 'first-line'});
      else if ((repair ?? null) !== got.repair) mismatches.push({...entry, kind: 'repair'});
      else matching++;
    }
  }
  return {total, matching, mismatches};
}

test('the committed property-grammar matrix is the pinned editor\'s systematic extraction', () => {
  assert.equal(artifact.meta.schema, 'oracle-property-grammar-v1');
  assert.equal(artifact.meta.oracle, '@astryxdesign/cli 0.7.17');
  assert.equal(artifact.meta.commit, '0b48882df9c0bf8e49c8f7306737b6972c8dcd15');
  assert.equal(artifact.meta.properties, 555);
  assert.equal(artifact.meta.control.agreed, artifact.meta.control.checked);
  assert.ok(artifact.meta.control.built > 0);
  assert.ok(artifact.meta.cases > 20000);
  assert.ok(artifact.meta.families.keyword > 8000);
  assert.ok(artifact.meta.families.sample > 500);
  assert.ok(artifact.meta.families.initial > 100);
  assert.ok(artifact.meta.families.primitive > 8000);
  assert.ok(artifact.meta.families.malformed > 5000);
  const count = artifact.groups.reduce((sum, group) => sum + group.cases.length, 0);
  assert.equal(count, artifact.meta.cases);
  assert.equal(artifact.groups.length, 555);
  // Every property has positive coverage: at least a keyword, a generated
  // sample, or its MDN initial value. The no-grammar Chrome properties are
  // excluded from this requirement because upstream intentionally checks no
  // value there.
  const missing = artifact.groups.filter(group => {
    const coverage = artifact.meta.positiveCoverage[group.p];
    return coverage && coverage.keyword + coverage.sample + coverage.initial === 0 && !group.p.startsWith('timeline-') &&
      !['border-shape', 'flex-line-count', 'frame-sizing', 'link-parameters', 'path-length', 'scroll-axis-lock', 'text-fit', 'view-transition-scope', 'window-drag'].includes(group.p);
  }).map(group => group.p);
  assert.deepEqual(missing, []);
});

test('every systematic property-grammar case replays with the fixed first line and repair', {timeout: 300000}, () => {
  const {total, matching, mismatches} = replay();
  assert.equal(total, artifact.meta.cases);
  assert.equal(matching + mismatches.length, total);
  if (process.env.ORACLE_PROPERTY_GRAMMAR_REPORT) {
    fs.writeFileSync(process.env.ORACLE_PROPERTY_GRAMMAR_REPORT, JSON.stringify(mismatches, null, 1));
  }
  assert.deepEqual(mismatches, []);
  assert.equal(matching, total);
});
