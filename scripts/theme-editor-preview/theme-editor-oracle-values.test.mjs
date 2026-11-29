import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {localCompileRows, localFirstLine, readEditorSettingsAsMeant} from '../theme-editor-oracle-harness.mjs';
import {editorCssProperties, editorCssTypeMatches, editorDeclarationProblem, editorTokenType, editorValueProblem, editorVariableProblem} from '../theme-editor-value-validation.mjs';
import {editorColorValueProblem} from '../theme-editor-css-color.mjs';
import {editorMathKindOfValue} from '../theme-editor-calc-validation.mjs';
import {editorComponentVariableNames} from '../theme-editor-component-settings.mjs';
import {fontListSetRefusal} from '../theme-editor-font-dial.mjs';
import {editorTypedInputReading} from '../theme-editor-set.mjs';

// CSS value verdicts against the pinned Astryx 0.7.17 editor
// (oracle-values.generated.json, made by scripts/theme-editor-oracle-values.mjs):
// every Core token and every CSS property the editor takes on a part, each
// with values of every kind, run through the fixed `set`. Each case is
// replayed through the Vue settings compile in the order it runs:
//
// - a token for the whole theme is compiled as a settings row
//   (compileEditorSettings, Core's declaration boundary scanner included);
// - a property on a part runs the compile's value stage for a part row, in
//   its order: the saved-row reading, the declaration boundary, unresolved
//   var() references, the font-list arms of a font-family, then the color
//   or value verdict, with the color routing read from
//   theme-editor-settings.mjs itself. The part
//   compiler's own coverage (which properties a Vue part writes) sits
//   between those steps in a real compile and is not what this replays.
//
// A Vue refusal carries the fixed repair as a trailing ` Use "<value>".`;
// the oracle's is the value of its first suggestion when that is a `set`
// of the same thing in the same scope. Both first line and repair must be
// exact.

const artifact = JSON.parse(fs.readFileSync(new URL('./oracle-values.generated.json', import.meta.url), 'utf8'));
const {tokenDefaults} = artifact;
const tokenTypes = Object.fromEntries(Object.keys(tokenDefaults).map(token => [token, editorTokenType(token)]));

// The compile's variable kinds, as compileEditorSettings derives them from
// the token table (no base theme).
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

// The compile's own routing: which tokens and part properties take the
// color verdict (theme-editor-css-color.mjs) instead of the value verdict.
const settingsSource = fs.readFileSync(new URL('../theme-editor-settings.mjs', import.meta.url), 'utf8');
const routing = name => new RegExp(new RegExp(`^const ${name} = \\/(.+)\\/;$`, 'm').exec(settingsSource)[1]);
const colorProperty = routing('colorProperty');
const colorToken = routing('colorToken');
const componentColorToken = routing('componentColorToken');
const colorRoute = (source, thing) => source === 0 ? colorToken.test(thing) || componentColorToken.test(thing) : colorProperty.test(thing);

const {analyzeDeclarationValue} = await import('../../packages/core/src/theme/declarationBoundary.ts');

function decodeLine(line, thing, value) {
  return line.split('§t').join(thing).split('"§v"').join(`"${value}"`);
}

/** A local refusal split into its first line and the repair it offers. */
function splitRepair(message) {
  const match = / Use ("(?:[^"\\]|\\.)*")\.$/.exec(message);
  return match
    ? {line: message.slice(0, match.index), repair: JSON.parse(match[1])}
    : {line: message, repair: null};
}

// The typed-input reading every oracle case ran through in the fixed `set`
// (theme-editor-set.mjs, the real set path's own reading). A refusal it
// gives carries the first line and the repair its first suggestion holds,
// in the same shape the compile verdicts embed them.
function typedRefusal(refusal) {
  return refusal.repair != null ? `${refusal.line} Use ${JSON.stringify(refusal.repair)}.` : refusal.line;
}

// The vetting a repair passes before it is offered (Astryx 0.7.17
// vetSuggestions: a set line is offered only when set takes it). For this
// replay that is the whole typed reading and compile-stage chain again, at
// one depth so a repair's own repair is never vet-recursed.
function makeVet(thing, source, on, depth = 0) {
  return fixed => depth >= 1 ? true : outcomeOf(thing, fixed, source, on, depth + 1) == null;
}

function verdictChain(thing, value, source, on, depth) {
  const malformed = editorDeclarationProblem(value, analyzeDeclarationValue);
  if (malformed) return malformed;
  const vet = makeVet(thing, source, on, depth);
  const unresolved = editorVariableProblem(value, tokenDefaults, {
    reads: on ? editorComponentVariableNames(on) : undefined,
    vet,
  });
  if (unresolved) return unresolved;
  const fontish = source === 'property' ? thing === 'font-family' : thing.startsWith('--font-family');
  if (fontish && !/\b(?:var|env)\(/i.test(value)) {
    // The font judgment gives the oracle's first line apart from the repair
    // its suggestions carry; the replay compares both channels, so the two
    // are folded back into the one string splitRepair reads them out of.
    const refusal = fontListSetRefusal(thing, value, {presets: false, resolves: () => false, notes: []});
    if (refusal) return typedRefusal(refusal);
  }
  const isColor = source === 'token'
    ? colorToken.test(thing) || componentColorToken.test(thing)
    : colorProperty.test(thing.replace(/[A-Z]/g, character => `-${character.toLowerCase()}`));
  if (source === 'token') {
    const keyword = editorTokenKeyword(thing, value);
    if (keyword) return keyword;
  }
  return isColor
    ? editorColorValueProblem(thing, value, {token: source === 'token', tokenTypes})
    : editorValueProblem(source, thing, value, {variableKinds, tokenTypes});
}

// editorTokenKeywordProblem is imported lazily below in tokenOutcome's
// chain; hoisted here for verdictChain.
import {editorTokenKeywordProblem as editorTokenKeyword} from '../theme-editor-value-validation.mjs';

function outcomeOf(thing, typed, source, on, depth = 0) {
  // The typed-input reading first: what `set` reads the value as is what
  // the verdicts judge, and its own refusals are the oracle's first lines.
  const read = depth === 0
    ? editorTypedInputReading(thing, typed, {themeMode: 'both', ...(on ? {on} : {})})
    : {thing, value: typed};
  if (read.refusal) {
    const {line, repair} = read.refusal;
    if (repair != null && outcomeOf(read.thing ?? thing, repair, source, on, 1) != null) {
      return line;
    }
    return typedRefusal(read.refusal);
  }
  return verdictChain(read.thing ?? thing, read.value, source, on, depth);
}

function tokenOutcome(thing, value) {
  return outcomeOf(thing, value, 'token', null, 0);
}

function propertyOutcome(thing, typed, on) {
  return outcomeOf(thing, typed, 'property', on, 0);
}

/** Every case replayed; the cases whose first line or repair differs. */
function replay() {
  const mismatches = [];
  let total = 0;
  for (const group of artifact.groups) {
    for (const [value, line, repair] of group.cases) {
      total++;
      const local = group.s === 0 ? tokenOutcome(group.thing, value) : propertyOutcome(group.thing, value, artifact.meta.part);
      const expected = line === 0 ? null : decodeLine(line, group.thing, value);
      const got = local == null ? null : splitRepair(local);
      const id = `${group.f} ${group.s === 0 ? 'token' : 'property'} ${group.thing} ${JSON.stringify(value)}`;
      const entry = {id, group, value, expected, repair: repair ?? null, got};
      if (expected == null && got == null) continue;
      if (expected == null) mismatches.push({...entry, kind: 'oracle-accepts'});
      else if (got == null) mismatches.push({...entry, kind: 'oracle-refuses'});
      else if (got.line !== expected) mismatches.push({...entry, kind: 'first-line'});
      else if ((repair ?? null) !== got.repair) mismatches.push({...entry, kind: 'repair'});
    }
  }
  return {total, mismatches};
}

// The residual attributions, each naming the layer whose reading a
// regression would trace to. Every cause below the line is closed: the
// typed-input reading the fixed `set` runs first (theme-editor-set.mjs
// editorTypedReading, replayed here before the compile-stage verdicts)
// reads the pasted labels, the second declarations, the stray brackets
// and quotes and the light-dark pairs exactly as the oracle does; the
// var() repairs are vetted through the same chain (makeVet), and the font
// list verdicts carry the repair the fixed `set` shows. The counts stay
// pinned at zero so a regression names its cause instead of passing as an
// unattributed diff.
const OWN_LABEL = /^\s*\{?\s*["']?([a-zA-Z][a-zA-Z0-9 _-]*?|--[a-z0-9-]+)["']?\s*[:=]/;
const NAMED_RESIDUALS = new Map([
  ['first-line tokenDeep token --spacing-4 "`4px`"', 'typed reading'],
  ['first-line tokenDeep token --spacing-4 "spacing-4: 4px"', 'token label words'],
  ['first-line tokenDeep token --spacing-4 "dark: 4px"', 'token label words'],
  ['first-line tokenDeep token --spacing-4 "hover: 4px"', 'token label words'],
]);
function residualCause(entry) {
  const {group, value, kind, got} = entry;
  const named = NAMED_RESIDUALS.get(`${kind} ${entry.id}`);
  if (named) return named;
  const label = OWN_LABEL.exec(value)?.[1]?.toLowerCase();
  // theme-editor-css-color.mjs causes, closed: the color verdict reads the
  // unsafe value, the labels, the light-dark() separator, the whole var()
  // fallback and the kind mismatch as the fixed editor does, with the
  // meant() cascade's vetted repair.
  if (colorRoute(group.s, group.thing)) {
    const expected = entry.expected ?? '';
    if (expected.includes('cannot be a CSS value')) return 'css-color: unsafe value';
    if (expected.includes('is labeled')) return 'css-color: other property label';
    if (label === group.thing) return 'css-color: own label';
    if (kind === 'first-line' && `${got.line}.` === expected) return 'css-color: kind mismatch period';
    if (kind === 'oracle-refuses' && /^var\(/.test(value)) return 'css-color: whole var() fallback';
    if (expected.includes('separates its two colors')) return 'css-color: light-dark() separator';
    if (kind === 'repair' && /^["'].*["']$/.test(value)) return 'css-color: quoted color repair';
    return null;
  }
  // The typed-input reading the fixed `set` runs before any verdict:
  // a pasted `name: value`, a second declaration or a stray bracket or
  // quote cut off, a light and a dark color for a background.
  if (kind === 'oracle-accepts') {
    if (label === group.thing || /cannot be a CSS value/.test(got.line) ||
        /^(?:background|background-image)$/.test(group.thing) && value === 'red, blue') return 'typed reading';
  }
  // The var() repair is offered only once vetted for the thing it is set
  // on, through makeVet here.
  if (kind === 'repair' && /is not a CSS variable reference|is not a design token/.test(got.line)) return 'var repair vetting';
  // theme-editor-font-dial.mjs fontListSetRefusal carries the repair the
  // fixed `set` shows.
  if (kind === 'repair' && (group.thing === 'font-family' || group.thing.startsWith('--font-family'))) return 'font list repair';
  return null;
}

// The residual counts, by cause (see residualCause). All closed: the
// replay is the fixed editor's reading at every case.
const RESIDUAL_COUNTS = {};

test('the committed value verdicts are the pinned editor\'s, at full breadth', () => {
  assert.equal(artifact.meta.schema, 'oracle-values-v1');
  assert.equal(artifact.meta.oracle, '@astryxdesign/cli 0.7.17');
  assert.equal(artifact.meta.commit, '0b48882df9c0bf8e49c8f7306737b6972c8dcd15');
  assert.equal(artifact.meta.properties, 555);
  assert.equal(artifact.cssProperties.length, 556);
  assert.equal(artifact.meta.control.agreed, artifact.meta.control.checked);
  assert.ok(artifact.meta.control.built > 0);
  assert.ok(artifact.meta.cases > 49000);
  assert.deepEqual(Object.keys(artifact.meta.families), ['seed', 'token', 'tokenDeep', 'property', 'propertyDeep']);
  const count = artifact.groups.reduce((sum, group) => sum + group.cases.length, 0);
  assert.equal(count, artifact.meta.cases);
});

test('the property names and CSS type verdicts are the pinned css-tree readings', () => {
  assert.deepEqual([...editorCssProperties()].sort(), artifact.cssProperties);
  const differ = [];
  for (const [type, accepted] of Object.entries(artifact.types.matches)) {
    const takes = new Set(accepted);
    for (const value of artifact.types.values) {
      if (editorCssTypeMatches(type, value) !== takes.has(value)) differ.push(`${type} ${JSON.stringify(value)}`);
    }
  }
  assert.deepEqual(differ, []);
});

test('every value case replays through the Vue compile with the fixed first line and repair', {timeout: 300000}, () => {
  const {total, mismatches} = replay();
  assert.equal(total, artifact.meta.cases);
  const causes = {};
  const unattributed = [];
  for (const entry of mismatches) {
    const cause = residualCause(entry);
    if (!cause) unattributed.push({id: `${entry.kind} ${entry.id}`, expected: entry.expected, repair: entry.repair, got: entry.got});
    else causes[cause] = (causes[cause] ?? 0) + 1;
  }
  if (process.env.ORACLE_VALUES_REPORT) {
    fs.writeFileSync(process.env.ORACLE_VALUES_REPORT, JSON.stringify(mismatches.map(({group, ...entry}) => ({...entry, cause: residualCause({group, ...entry})})), null, 1));
  }
  assert.deepEqual(unattributed, []);
  assert.deepEqual(causes, RESIDUAL_COUNTS);
});

test('no value a CSS declaration cannot hold is accepted, on any row', () => {
  // The fixed editor refuses every one as written (isSafeValue), on a
  // token, a part property or a dial: the compile of a saved row never
  // takes one. (Typed input is another thing: its own reading cuts a
  // second declaration or a stray quote before any verdict, so what it
  // saves is never the unsafe text — this checks the text as written.)
  const unsafe = new Set();
  for (const group of artifact.groups) {
    for (const [value] of group.cases) if (/[;{}<>]|\/\*|!\s*important|\\[09]\s*$/i.test(value)) unsafe.add(value);
  }
  for (const value of ["'4px", '"Inter', 'calc(1px + 2px', 'rgb(1 2 3))', '4px\nmargin: 0', 'Inter</style>', 'red; }', '4px /* c']) unsafe.add(value);
  assert.ok(unsafe.size >= 20, `${unsafe.size} unsafe values`);
  // The compile-stage chain as a saved row meets it: no typed-input
  // reading first.
  const savedOutcome = (source, thing, value) => {
    if (source === 'token') {
      try {
        localCompileRows([{source, thing, value}], {tokenDefaults});
        return null;
      } catch (error) {
        return localFirstLine(error.message);
      }
    }
    return verdictChain(thing, value, source, artifact.meta.part, 0);
  };
  const accepted = [];
  for (const value of unsafe) {
    if (savedOutcome('token', '--spacing-4', value) == null) accepted.push(`--spacing-4 ${value}`);
    if (savedOutcome('token', '--color-accent', value) == null) accepted.push(`--color-accent ${value}`);
    if (savedOutcome('token', '--font-family-body', value) == null) accepted.push(`--font-family-body ${value}`);
    for (const thing of ['width', 'color', 'font-family', 'content', 'border-shape']) {
      if (savedOutcome('property', thing, value) == null) accepted.push(`${thing} ${value}`);
    }
    for (const dial of ['font', 'spacing', 'corners', 'text-size', 'headings', 'buttons', 'surfaces', 'type']) {
      try {
        localCompileRows([{source: 'dial', thing: dial, value}], {tokenDefaults});
        accepted.push(`dial ${dial} ${value}`);
      } catch {
        // Refused, as it must be.
      }
    }
  }
  assert.deepEqual(accepted, []);
});
