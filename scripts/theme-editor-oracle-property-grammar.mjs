#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Generator: property-grammar verdicts of the pinned Astryx 0.7.17 theme
// editor for every standard CSS property it takes on a part. The matrix is
// systematic rather than hand-picked: every standalone grammar keyword,
// grammar-generated valid samples, MDN initial values, type-directed samples,
// wrong primitive kinds, CSS-wide keywords, variable/math forms and malformed
// values. Each case is run through the fixed `theme editor set` command in a
// throwaway project whose theme source does not parse, exactly as
// theme-editor-oracle-values.mjs does: a value passing every editor check
// stops at that parse refusal, which is read as accepted; a control sample is
// run again in an intact project.
//
// Usage: node scripts/theme-editor-oracle-property-grammar.mjs
// Output: scripts/theme-editor-preview/oracle-property-grammar.generated.json
import fs from 'node:fs';
import path from 'node:path';
import {
  loadOracleModules,
  makeOracleProject,
  oracleCommit,
  oracleFirstLine,
  oracleVersion,
  repositoryRoot,
} from './theme-editor-oracle-harness.mjs';

const out = path.join(repositoryRoot, 'scripts/theme-editor-preview/oracle-property-grammar.generated.json');
const PART = 'card';

const modules = await loadOracleModules();
const css = await import(path.join(modules.api, '_css.mjs'));
const runtime = await import(path.join(modules.cli, 'foundation/runtime/css-tree.mjs'));
const csstree = runtime.cssTree();
const {themeEditSet} = await import(path.join(modules.api, 'set/set.mjs'));
const {themeEditNew} = await import(path.join(modules.api, 'new/new.mjs'));

// ---------------------------------------------------------------------------
// Projects: one whose theme source never parses (each accepted value stops
// before the build), one intact for the control sample.
async function probeProject() {
  const cwd = makeOracleProject({bases: ['neutral']});
  await themeEditNew('probe', {cwd, like: 'neutral'});
  const dir = path.join(cwd, 'themes/probe');
  const snapshot = () => new Map(fs.readdirSync(dir).map(name => [name, fs.readFileSync(path.join(dir, name))]));
  return {cwd, dir, snapshot};
}
const broken = await probeProject();
fs.writeFileSync(path.join(broken.dir, 'probe.theme.ts'), 'this is {{{ not a theme source');
const brokenFiles = broken.snapshot();
const intact = await probeProject();
const intactFiles = intact.snapshot();
const restore = (project, files) => {
  for (const name of fs.readdirSync(project.dir)) if (!files.has(name)) fs.rmSync(path.join(project.dir, name), {recursive: true, force: true});
  for (const [name, bytes] of files) fs.writeFileSync(path.join(project.dir, name), bytes);
};
const BROKEN_SOURCE = /^probe\.theme\.ts does not parse \(line 1\)/;

const ctx = await modules.context.context(broken.cwd);
const tokenDefaults = ctx.project.core.tokenDefaults;

/** One `set` through the fixed CLI: accepted, or the refusal's first line and suggestions. */
async function oracleSet(project, files, row) {
  try {
    await themeEditSet('probe', row.property, row.value, {cwd: project.cwd, on: PART});
    restore(project, files);
    return {accepted: true, built: true};
  } catch (error) {
    const message = String(error?.message ?? error);
    if (project === broken && BROKEN_SOURCE.test(message)) return {accepted: true};
    if (!error || error.name !== 'AstryxError') throw error;
    return {
      accepted: false,
      message: oracleFirstLine(message),
      suggestions: (error.suggestions ?? []).map(({name}) => name),
    };
  }
}

/** The repair a refusal offers: its first suggestion's value, when that sets the same property in the same scope. */
function repairOf(row, suggestions) {
  const line = suggestions[0] ? modules.vet.readSetLine(suggestions[0], 'probe') : null;
  if (!line || line.thing !== row.property) return null;
  const flags = line.flags ?? {};
  if ((flags.on ?? null) !== PART || flags.when || flags.state || flags.mode || flags.only) return null;
  return line.value;
}

// ---------------------------------------------------------------------------
// Grammar-driven sample generation. This is not the validator: it only makes
// candidates. Every generated candidate is then filtered by the oracle's own
// matchValue before it is classed as a positive sample, and every case is
// still probed through the fixed command.
function hash32(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function rngFor(seed) {
  let a = hash32(seed) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (items, rng) => items[Math.floor(rng() * items.length)];
function shuffled(items, rng) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Terminal css-tree types (the token productions have no syntax tree). */
const TERMINALS = {
  'integer': ['1', '2'], 'ident-token': ['x', 'hero'], 'function-token': ['x('], 'hash-token': ['#f00'],
  'string-token': ['"x"'], 'url-token': ['url(x.png)'], 'dimension-token': ['1px'], 'number-token': ['1'],
  'percentage-token': ['50%'], 'string': ['"x"'], 'ident': ['x'], 'percentage': ['50%'], 'zero': ['0'],
  'number': ['1', '0.5'], 'custom-ident': ['x', 'hero'], 'dashed-ident': ['--x'], 'custom-property-name': ['--x'],
  'hex-color': ['#0064e0'], 'an-plus-b': ['2n+1'], 'urange': ['U+00FF'], 'declaration-value': ['x'], 'any-value': ['x'],
  'dimension': ['1px'], 'angle': ['45deg', '0.25turn'], 'decibel': ['1dB'], 'frequency': ['1kHz'], 'flex': ['1fr'],
  'length': ['1px', '2em'], 'resolution': ['1dppx'], 'semitones': ['1st'], 'time': ['200ms', '0.2s'], 'attr-unit': ['px'],
  // Token productions that cannot form a value on their own. They appear only
  // in selector grammars, but a sample must still terminate if one is reached.
  'at-keyword-token': ['@x'], 'bad-string-token': ['"x'], 'bad-url-token': ['url('], 'delim-token': ['+'],
  'whitespace-token': [' '], 'CDO-token': ['<!--'], 'CDC-token': ['-->'], 'colon-token': [':'], 'semicolon-token': [';'],
  'comma-token': [','], '[-token': ['['], ']-token': [']'], '(-token': ['('], ')-token': [')'], '{-token': ['{'], '}-token': ['}'],
  'id-selector': ['#x'],
};
const literal = node => {
  if (node.type === 'String') return node.value.replace(/^'(.*)'$/s, '$1');
  if (node.type === 'AtKeyword') return `@${node.name}`;
  if (node.type === 'Function') return `${node.name}(`;
  if (node.type === 'Token') return node.value;
  if (node.type === 'Comma') return ',';
  return null;
};
function sampleNode(node, rng, state, depth) {
  if (!node || depth > 8) return null;
  if (node.type === 'Keyword') return node.name;
  const lit = literal(node);
  if (lit != null) return lit;
  if (node.type === 'Type') {
    if (TERMINALS[node.name]) return pick(TERMINALS[node.name], rng);
    if (state.types.has(node.name) || depth >= 7) return null;
    const syntax = csstree.lexer.types[node.name]?.syntax;
    if (!syntax) return null;
    state.types.add(node.name);
    const out = sampleNode(syntax, rng, state, depth + 1);
    state.types.delete(node.name);
    return out;
  }
  if (node.type === 'Property') {
    if (state.properties.has(node.name) || depth >= 7) return null;
    const syntax = csstree.lexer.properties[node.name]?.syntax;
    if (!syntax) return null;
    state.properties.add(node.name);
    const out = sampleNode(syntax, rng, state, depth + 1);
    state.properties.delete(node.name);
    return out;
  }
  if (node.type === 'Multiplier') {
    const unlimited = node.max === 0;
    const optional = node.min === 0;
    if (optional && rng() < (depth > 3 ? 0.82 : 0.58)) return '';
    let count = Math.max(1, node.min);
    if (!unlimited && node.max > count && rng() < 0.35) count = Math.min(node.max, count + 1);
    if (unlimited && rng() < 0.22) count += 1;
    count = Math.min(count, 3);
    const parts = [];
    for (let i = 0; i < count; i++) {
      const part = sampleNode(node.term, rng, state, depth + 1);
      if (part == null || part === '') return null;
      parts.push(part);
    }
    return parts.join(node.comma ? ', ' : ' ');
  }
  if (node.type !== 'Group') return null;
  if (node.combinator === '|') {
    // Try a few alternatives within this one sample. Deep samples prefer
    // immediately terminal branches, so recursion terminates on broad types.
    const order = shuffled(node.terms.map((_, index) => index), rng);
    const simple = order.filter(index => ['Keyword', 'Type'].includes(node.terms[index].type));
    for (const index of (depth > 4 && simple.length ? [...simple, ...order] : order)) {
      const out = sampleNode(node.terms[index], rng, state, depth + 1);
      if (out != null && out !== '') return out;
    }
    return null;
  }
  let terms;
  if (node.combinator === ' ') terms = node.terms;
  else if (node.combinator === '&&') terms = shuffled(node.terms, rng);
  else if (node.combinator === '||') {
    const order = shuffled(node.terms, rng);
    terms = order.filter(() => rng() < 0.58);
    if (!terms.length) terms = [order[0]];
  } else return null;
  const parts = [];
  for (const term of terms) {
    const part = sampleNode(term, rng, state, depth + 1);
    if (part == null) return null;
    if (part !== '') parts.push(part);
  }
  return parts.length ? parts.join(' ') : '';
}

/** Up to `target` distinct non-keyword values generated from the property grammar. */
function generatedSamples(property, target = 2) {
  const syntax = css.propertyGrammar(property);
  if (!syntax) return [];
  const rng = rngFor(`${property}:grammar`);
  const out = new Set();
  for (let attempt = 0; attempt < 140 && out.size < target; attempt++) {
    const value = sampleNode(syntax, rng, {types: new Set(), properties: new Set()}, 0)
      ?.replace(/\s+/g, ' ')
      .trim();
    if (!value || value.length > 160 || /^[a-z][a-z0-9-]*$/.test(value)) continue;
    if (css.matchValue(property, value) && !css.belowRange(property, value)) out.add(value);
  }
  return [...out];
}

/** Every type a property grammar names, through type and property references. */
function grammarTypes(property) {
  const found = new Set();
  const seen = new Set();
  const walk = syntax => {
    if (!syntax) return;
    csstree.definitionSyntax.walk(syntax, node => {
      if (node.type === 'Type') {
        found.add(node.name);
        if (!seen.has(`t:${node.name}`)) {
          seen.add(`t:${node.name}`);
          walk(csstree.lexer.types[node.name]?.syntax);
        }
      } else if (node.type === 'Property' && !seen.has(`p:${node.name}`)) {
        seen.add(`p:${node.name}`);
        walk(csstree.lexer.properties[node.name]?.syntax);
      }
    });
  };
  walk(css.propertyGrammar(property));
  return found;
}

// ---------------------------------------------------------------------------
// Cases. Family codes keep the committed artifact compact.
const FAMILY = {
  keyword: 0,      // every standalone keyword the oracle grammar itself accepts
  sample: 1,       // values generated by walking that property's grammar
  initial: 2,      // MDN initial value as the oracle reads it
  directed: 3,     // type-directed samples for types in the property grammar
  primitive: 4,    // right/wrong primitive kinds across every property
  wide: 5,         // CSS-wide keywords
  variable: 6,     // var()/env() references and fallbacks
  math: 7,         // CSS math, sound and unsound
  malformed: 8,    // malformed or declaration-unsafe input
  typo: 9,         // keyword misspellings
};
const FAMILY_NAMES = Object.fromEntries(Object.entries(FAMILY).map(([name, code]) => [code, name]));
const rows = [];
const seen = new Set();
function add(property, family, value) {
  if (typeof value !== 'string' || !value.trim()) return;
  const key = `${property}\0${value}`;
  if (seen.has(key)) return;
  seen.add(key);
  rows.push({property, family, value});
}
const typos = word => {
  if (word.length < 4) return [];
  const mid = Math.floor(word.length / 2);
  const swapped = word.slice(0, mid - 1) + word[mid] + word[mid - 1] + word.slice(mid + 1);
  return [...new Set([word.slice(0, -1), word + word.at(-1), swapped])].filter(t => t !== word);
};

// A CSS property that is also a dial's name (font) is that dial when set
// --on a part, not the property: it has no property verdict here.
const properties = [...css.cssProperties()].sort().filter(property => !modules.tables.DIALS[property]);

const PRIMITIVE = [
  'banana', 'auto', 'none', 'normal', '0', '1', '1.5', '-1', '4px', '-4px', '50%', '200ms', '45deg', '1fr',
  'red', '"x"', 'url(x.png)', 'linear-gradient(red, blue)', '1px solid red', '4px 8px',
];
const CSS_WIDE = ['inherit', 'initial', 'unset', 'revert', 'revert-layer', 'INHERIT'];
const VARIABLE = [
  'var(--x)', 'var(--x, 4px)', 'var(--x, red)', 'var(--x,)', 'var(--spacing-4)', 'var(--color-accent)',
  'var(--duration-fast)', 'var(--nope)', 'var(spacing-4)', 'env(safe-area-inset-top)', 'env(safe-area-inset-top, 4px)',
  // Negative fallbacks pin the oracle's separate grammar, fallback-expansion
  // and below-range passes: their verdict is property-specific, never a
  // generic sign rule.
  'var(--x, -1)', 'var(--x, -1px)', 'var(--x, -1ms)', 'var(--x, calc(-1))',
];
const MATH = [
  'calc(1px + 2px)', 'calc(1px+2px)', 'calc(1px + 2)', 'calc(2 * 3)', 'min(1px, 2%)', 'clamp(1px, 2px, 3px)',
  'pow(2, 3)', 'calc(pow(2, 3) * 1px)', 'round(1.5px, 1px)', 'calc(1px + 2px',
  // Negative math with a valid fallback pins an upstream subtlety: matchValue
  // substitutes/typing-checks var()s, while belowRange reads the written value
  // itself rather than each substituted stand-in.
  'calc(var(--x, 1px) * -1)', 'calc(var(--x, 1ms) * -1)', 'calc(var(--x, 1) * -1)',
  'min(var(--x, 1px), -1px)', 'min(var(--x, 1ms), -1ms)', 'calc(var(--x, -1px) + 0px)',
];
const MALFORMED = [
  'calc()', 'linear-gradient()', 'rgb(1 2)', '4px !important', '4px; color: red', '<length>', '4px\\9',
  '"4px"', '4px)', 'red /* c */', 'width: 4px', 'NaN', ',',
];
const DIRECTED = {
  length: ['2em', '0.5rem'], percentage: ['12.5%'], number: ['0.5', '2'], integer: ['2', '1.5'],
  time: ['0.2s', '2s'], angle: ['0.25turn', '90deg'], frequency: ['2kHz'], resolution: ['2dppx'], flex: ['2fr'],
  color: ['#0064e0', 'rgb(1 2 3)'], string: ['"abc"'], 'string-token': ['"abc"'], ident: ['hero'], 'ident-token': ['hero'],
  'custom-ident': ['hero'], url: ['url("x.png")'], 'url-token': ['url("x.png")'], image: ['image-set("x.png" 1x)'],
  ratio: ['16 / 9'], position: ['left top'], 'easing-function': ['steps(4, end)'], 'line-width': ['thick'],
};

for (const property of properties) {
  // Positive systematic coverage first.
  const keywords = (css.keywordsOf(property) ?? [])
    .filter(keyword => /^[a-z][a-z0-9-]*$/.test(keyword));
  const validKeywords = keywords.filter(keyword => css.matchValue(property, keyword) && !css.belowRange(property, keyword));
  for (const keyword of validKeywords) add(property, FAMILY.keyword, keyword);
  for (const sample of generatedSamples(property)) add(property, FAMILY.sample, sample);
  const initial = css.initialOf(property);
  if (initial) add(property, FAMILY.initial, initial);

  // Type-directed coverage: each primitive family named anywhere in the
  // property grammar gets a value of that family, whether or not it can stand
  // alone (the oracle verdict decides that).
  const types = grammarTypes(property);
  for (const [type, values] of Object.entries(DIRECTED)) {
    if (types.has(type)) for (const value of values) add(property, FAMILY.directed, value);
  }

  // Uniform wrong-kind, CSS-wide, variable/math and malformed coverage.
  for (const value of PRIMITIVE) add(property, FAMILY.primitive, value);
  for (const value of CSS_WIDE) add(property, FAMILY.wide, value);
  for (const value of VARIABLE) add(property, FAMILY.variable, value);
  for (const value of MATH) add(property, FAMILY.math, value);
  for (const value of MALFORMED) add(property, FAMILY.malformed, value);
  if (validKeywords[0]) for (const typo of typos(validKeywords[0])) add(property, FAMILY.typo, typo);
}

// ---------------------------------------------------------------------------
// Run every case; a deterministic control sample again in the intact project.
const started = Date.now();
const results = [];
let index = 0;
for (const row of rows) {
  const result = await oracleSet(broken, brokenFiles, row);
  results.push(result);
  if (++index % 2500 === 0) console.log(`${index}/${rows.length} in ${Math.round((Date.now() - started) / 1000)}s`);
}
restore(broken, brokenFiles);
const control = {checked: 0, agreed: 0, built: 0, disagreements: []};
for (let at = 0; at < rows.length; at += 997) {
  const row = rows[at];
  const fresh = await oracleSet(intact, intactFiles, row);
  restore(intact, intactFiles);
  const probed = results[at];
  control.checked++;
  if (fresh.built) control.built++;
  const same = fresh.accepted === probed.accepted &&
    (fresh.accepted || (fresh.message === probed.message && JSON.stringify(fresh.suggestions) === JSON.stringify(probed.suggestions)));
  if (same) control.agreed++;
  else control.disagreements.push({row, probed, fresh});
}
if (control.disagreements.length) {
  console.error(JSON.stringify(control.disagreements, null, 2));
  throw new Error(`${control.disagreements.length} control cases differ between the unbuilt and built projects`);
}

// ---------------------------------------------------------------------------
// Encode: one group per property; each case is [family, value, line, repair?]
// with line 0 for accepted. Refusal lines use the same §t/§v compression as
// oracle-values.generated.json and are round-trip checked.
function encodeLine(line, thing, value) {
  if (line.includes('§')) return line;
  let encoded = line;
  if (value.length >= 2) encoded = encoded.split(`"${value}"`).join('"§v"');
  if (thing.length >= 3) encoded = encoded.split(thing).join('§t');
  return encoded;
}
function decodeLine(line, thing, value) {
  return line.split('§t').join(thing).split('"§v"').join(`"${value}"`);
}
const groups = new Map();
const counts = {cases: rows.length, accepted: 0, refused: 0, repaired: 0};
const families = {};
for (const [at, row] of rows.entries()) {
  const result = results[at];
  if (!groups.has(row.property)) groups.set(row.property, {p: row.property, cases: []});
  const familyName = FAMILY_NAMES[row.family];
  families[familyName] = (families[familyName] ?? 0) + 1;
  if (result.accepted) {
    counts.accepted++;
    groups.get(row.property).cases.push([row.family, row.value, 0]);
    continue;
  }
  counts.refused++;
  let line = encodeLine(result.message, row.property, row.value);
  if (decodeLine(line, row.property, row.value) !== result.message) line = result.message;
  if (decodeLine(line, row.property, row.value) !== result.message) throw new Error(`line does not round-trip: ${result.message}`);
  const repair = repairOf(row, result.suggestions);
  if (repair != null) counts.repaired++;
  groups.get(row.property).cases.push(repair == null ? [row.family, row.value, line] : [row.family, row.value, line, repair]);
}
const coverage = Object.fromEntries([...groups.values()].map(group => [group.p, {
  keyword: group.cases.filter(([family]) => family === FAMILY.keyword).length,
  sample: group.cases.filter(([family]) => family === FAMILY.sample).length,
  initial: group.cases.filter(([family]) => family === FAMILY.initial).length,
}]));
const artifact = {
  meta: {
    schema: 'oracle-property-grammar-v1',
    oracle: oracleVersion,
    commit: oracleCommit,
    generator: 'scripts/theme-editor-oracle-property-grammar.mjs',
    part: PART,
    base: 'neutral',
    ...counts,
    families,
    properties: properties.length,
    control: {checked: control.checked, agreed: control.agreed, built: control.built},
    semantics: {
      groups: 'One group per CSS property p set --on meta.part. Each case is [family, value, line, repair?].',
      families: Object.fromEntries(Object.entries(FAMILY).map(([name, code]) => [code, name])),
      line: '0 when the fixed `set` takes the value (every check before the build passes); else the refusal\'s first line without "Nothing was changed.", with "§t" for the property and "§v" in "§v" for the value (decode §t first, then "§v").',
      repair: 'The value of the refusal\'s first suggestion as the set command shows it, when that suggestion is a `set probe` of the same property with the same scope; absent otherwise.',
      positiveCoverage: 'coverage[p] counts the keyword, grammar-generated and MDN-initial positive seeds. keyword is every standalone keyword css.matchValue accepts for p; sample values are generated by a bounded deterministic walk of the css-tree grammar and accepted by css.matchValue before probing.',
      control: 'Every 997th case was run again in an intact project (accepted ones built); all agreed with the unbuilt run.',
      tokenDefaults: 'Core 0.7.17 tokenDefaults as the fixed editor reads them (ctx.project.core.tokenDefaults): the token table a replay compiles against.',
      cssProperties: 'The CSS property names the fixed editor takes on a part (cssProperties()), excluding only font because font is the dial when used with --on.',
      colorProperties: 'Color properties are included. The fixed editor deliberately bypasses the css-tree property check for them after the generic grammar pass and applies its own fixed-color checker; their deep color matrix is oracle-values/generated color coverage, while this artifact pins the property-path composition.',
      noGrammar: 'The NOT_IN_MDN_YET properties have no css-tree grammar; upstream accepts any safe value for them. They are included so that special case stays pinned.',
    },
    positiveCoverage: coverage,
  },
  tokenDefaults,
  cssProperties: [...css.cssProperties()].sort(),
  groups: [...groups.values()],
};
fs.writeFileSync(out, `${JSON.stringify(artifact)}\n`);
console.log(`wrote ${path.relative(repositoryRoot, out)}: ${counts.cases} cases (${counts.accepted} accepted, ${counts.refused} refused, ${counts.repaired} with a repair) in ${Math.round((Date.now() - started) / 1000)}s; control ${control.agreed}/${control.checked} (${control.built} built)`);
