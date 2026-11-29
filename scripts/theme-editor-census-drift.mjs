#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Semantic drift analysis between the Vue theme census and the fixed oracle PartData.
 * @input scripts/theme-editor-preview/oracle-census.generated.json (fixed
 *   @astryxdesign/cli 0.7.17 partData) and the Vue census
 *   (scripts/theme-editor-census-render.mjs, cached by content digest)
 * @output test-results/census-drift-report.json plus a stdout summary: every
 *   reading-level difference classified `formatting` (equal after value
 *   normalization) or `semantic` (a divergence the property-checks engine
 *   could observe)
 * @position census fidelity evidence. The parity gate
 *   (theme-editor-census-oracle-parity.test.mjs) compares token name sets,
 *   pairs and record fields; this report goes one level deeper — the readings
 *   the property-checks engine consumes (`own` tokens with their conditions,
 *   `own` values, the `at` table, `inside`, `held`) — and proves which of the
 *   strict-JSON differences are serialization noise from the two extraction
 *   pipelines (StyleX atomic CSS vs flattened semantic CSS) and which are
 *   semantic drift.
 *
 * Normalization (both sides, symmetrically):
 * - whitespace: removed entirely for comparison (CSS is whitespace-tolerant
 *   outside strings; StyleX minifies `color-mix(in srgb,a,b 15%)` where the
 *   Vue flattened stylesheet keeps author spacing);
 * - zero lengths: `0px`/`0em`/`0%`/… read as `0` (StyleX compiles numeric
 *   zero with a unit where the hand-written Vue CSS drops it);
 * - number forms: `.5`/`0.5`, trailing zeros (`1.50`/`1.5`);
 * - hex colors lowercased; `repeat(N,…)`/calc/color-mix spacing covered by
 *   the whitespace rule;
 * - oracle `values` is a flat array capped at 6 entries where the Vue census
 *   keeps a value -> conditions table: both read as the SET of values, with a
 *   truncation note when the oracle cap could hide entries.
 */

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {renderVueThemeCensus} from './theme-editor-census-render.mjs';
import {loadOracleCensus} from './theme-editor-census-oracle.mjs';

const OUT = fileURLToPath(new URL('../test-results/census-drift-report.json', import.meta.url));

/** Strip whitespace entirely, normalize zero units, number forms and hex case. */
export function normalizeCssValue(value) {
  let out = String(value ?? '').trim();
  // Zero is zero in any length/angle/time unit (and percentages).
  out = out.replace(/(?<![\w.])0(?:\.0+)?(?:px|em|rem|vh|vw|dvh|dvw|svh|svw|lvh|lvw|cm|mm|in|pt|pc|ch|ex|cap|ic|lh|rlh|vi|vb|vmin|vmax|%|deg|grad|rad|turn|ms|s|fr)\b/gi, '0');
  // `.5` and `0.5` are the same number; `1.50` is `1.5`.
  out = out.replace(/(?<![\w.])0+(\.\d+)/g, '$1');
  out = out.replace(/(\.\d*?)0+(?!\d)/g, '$1');
  // Hex colors are case-insensitive.
  out = out.replace(/#[0-9a-f]{3,8}\b/gi, hex => hex.toLowerCase());
  // Per-instance dynamic values compile to a private variable channel in both
  // censuses — `--x-width` in StyleX output, `--astryx-dialog-width` in the
  // Vue flattened stylesheet — and both stay unresolved `var()` references in
  // the readings. The channel name is incidental to the compile answer.
  out = out.replace(/var\(--(?:x|astryx)-[\w-]+\)/g, 'var(--private-channel)');
  // Quotation marks: `""` and `''` are the same empty/non-empty string.
  out = out.replace(/'/g, '"');
  // Keyframe names are compile-internal identifiers: StyleX hashes them
  // (`x10jkm1t-B`), the Vue port keeps semantic names
  // (`astryx-interaction-overlay-release`). Both are opaque animation channels.
  out = out.replace(/(?<![\w-])x[\da-z]+-B(?![\w-])/g, 'keyframe-channel');
  out = out.replace(/(?<![\w-])astryx-(?:[a-z][\w-]*?)(?:-release|-enter|-exit|-in|-out|-spin|-pulse|-fade|-appear|-disappear)+(?![\w-])/g, 'keyframe-channel');
  // Whitespace carries no meaning outside strings for these comparisons.
  out = out.replace(/\s+/g, '');
  return out.toLowerCase() === out ? out : out;
}

/** Condition text compared piecewise: order inside the attr group and spacing are formatting. */
function normalizeCond(cond) {
  const text = String(cond ?? '').trim() || 'always';
  const pieces = text.split(/\s+/).filter(Boolean).map(group => {
    if (group.startsWith(':') || group.startsWith('[')) return group.replace(/\s+/g, '').replace(/'/g, '"');
    return group.split(',').filter(Boolean).sort().join(',');
  });
  return pieces.join(' ').replace(/\[data-astryx-press=([^\]]+)\]/g, '[data-astryx-press=$1]');
}

/** The set of values a row records, whichever container shape the census uses. */
function valueSet(row) {
  const values = row?.values;
  if (Array.isArray(values)) return {set: new Set(values), capped: values.length >= 6};
  if (values && typeof values === 'object') return {set: new Set(Object.keys(values)), capped: false};
  return {set: new Set(), capped: false};
}

function tokenConds(row) {
  const out = new Map();
  for (const [token, conds] of Object.entries(row?.tokens ?? {})) {
    out.set(token, new Set((Array.isArray(conds) ? conds : [conds]).map(String)));
  }
  return out;
}

function classifyValueDiff(oracleValues, vueValues) {
  const missing = [...oracleValues].filter(v => !vueValues.has(v));
  const extra = [...vueValues].filter(v => !oracleValues.has(v));
  if (!missing.length && !extra.length) return null;
  // Formatting verdict: every strict difference vanishes under normalization.
  const norm = value => normalizeCssValue(value);
  const normOracle = new Set([...oracleValues].map(norm));
  const normVue = new Set([...vueValues].map(norm));
  const normMissing = [...normOracle].filter(v => !normVue.has(v));
  const normExtra = [...normVue].filter(v => !normOracle.has(v));
  if (!normMissing.length && !normExtra.length) {
    return {kind: 'formatting', missing, extra};
  }
  return {
    kind: 'semantic',
    missing: normMissing,
    extra: normExtra,
    strictMissing: missing,
    strictExtra: extra,
  };
}

function classifyCondDiff(oracleConds, vueConds) {
  const missing = [...oracleConds].filter(c => !vueConds.has(c));
  const extra = [...vueConds].filter(c => !oracleConds.has(c));
  if (!missing.length && !extra.length) return null;
  const normOracle = new Set([...oracleConds].map(normalizeCond));
  const normVue = new Set([...vueConds].map(normalizeCond));
  const normMissing = [...normOracle].filter(c => !normVue.has(c));
  const normExtra = [...normVue].filter(c => !normOracle.has(c));
  if (!normMissing.length && !normExtra.length) return {kind: 'formatting', missing, extra};
  return {kind: 'semantic', missing: normMissing, extra: normExtra, strictMissing: missing, strictExtra: extra};
}

/**
 * The state pieces of a condition (pseudos and runtime-state attributes),
 * dropping attribute equalities. The oracle replicates every reading under
 * the exact data-attribute combination of each catalog instance that carries
 * the part (a base declaration reads once per rendered variant combo); the
 * Vue census reads the same declaration once, unconditional, because one
 * semantic class carries base and variant rules and the variant condition
 * lives in the rule selector. Attribute-equality pieces are therefore
 * population noise across the two models; state pieces are comparable.
 */
function statePiecesOf(cond) {
  // Tokenize instead of splitting on whitespace: the oracle serialization
  // glues pseudo-elements onto attribute pieces (`[data-astryx-press="fading"]::before`)
  // where the Vue census keeps them space-separated — ordering and gluing are
  // serialization noise, so pieces compare sorted either way.
  const pieces = [];
  const text = String(cond ?? '');
  for (const match of text.matchAll(/\[data-[^\]]*\]|::?[a-z-]+(?:\([^)]*\))?/g)) {
    const piece = match[0].replace(/\s+/g, '').replace(/'/g, '"');
    // A relational `:has(A,B)` is the disjunction of `:has(A)` and `:has(B)`:
    // the fixed census keeps the one StyleX key's comma list inside a single
    // condition piece where the Vue flattened stylesheet writes the same rule
    // as a selector list (`.x:has(A), .x:has(B)`), one piece per selector.
    // The predicates are identical, so the pieces compare at single-target
    // granularity on both sides.
    const hasMatch = /^(:has\()(.*)(\))$/.exec(piece);
    if (hasMatch && hasMatch[2].includes(',')) {
      const targets = [];
      let depth = 0;
      let cur = '';
      for (const c of hasMatch[2]) {
        if (c === '(' || c === '[') depth++;
        else if (c === ')' || c === ']') depth--;
        if (depth === 0 && c === ',') {
          targets.push(cur);
          cur = '';
        } else cur += c;
      }
      targets.push(cur);
      for (const target of targets) if (target.trim()) pieces.push(`:has(${target.trim()})`);
      continue;
    }
    pieces.push(piece);
  }
  return pieces.sort().join(' ');
}

/**
 * Expand a condition whose `:has(A,B)` carries a comma list of targets into
 * one condition per target. The disjunction inside `:has` is exactly the
 * union of the single-target forms — the fixed census keeps the one StyleX
 * key verbatim where the Vue flattened stylesheet writes the same rule as a
 * selector list (`.x:has(A), .x:has(B)`) — so the expansion preserves the
 * predicate while aligning the serialization granularity.
 */
function expandHasDisjunctions(cond) {
  const text = String(cond ?? '');
  const idx = text.indexOf(':has(');
  if (idx === -1) return [text];
  let depth = 0;
  let end = -1;
  for (let i = idx + 4; i < text.length; i++) {
    const c = text[i];
    if (c === '(') depth++;
    else if (c === ')') {
      depth--;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  if (end === -1) return [text];
  const body = text.slice(idx + 5, end);
  const targets = [];
  let inner = 0;
  let cur = '';
  for (const c of body) {
    if (c === '(' || c === '[') inner++;
    else if (c === ')' || c === ']') inner--;
    if (inner === 0 && c === ',') {
      targets.push(cur);
      cur = '';
    } else cur += c;
  }
  targets.push(cur);
  const clean = targets.map(t => t.trim()).filter(Boolean);
  if (clean.length < 2) return [text];
  const out = [];
  for (const target of clean) {
    const replaced = `${text.slice(0, idx)}:has(${target})${text.slice(end + 1)}`;
    out.push(...expandHasDisjunctions(replaced));
  }
  return out;
}

/** Compare one part record's readings; returns a list of difference rows. */
export function comparePartReadings(part, oracleRec, vueRec) {
  const rows = [];
  const push = row => rows.push({part, ...row});

  // ---- own tokens + values, per property ----
  const props = new Set([...Object.keys(oracleRec.own ?? {}), ...Object.keys(vueRec.own ?? {})]);
  for (const prop of props) {
    const oRow = oracleRec.own?.[prop];
    const vRow = vueRec.own?.[prop];
    if (!oRow || !vRow) {
      push({reading: `own.${prop}`, kind: 'semantic', aspect: 'property-presence',
        oracle: Boolean(oRow), vue: Boolean(vRow)});
      continue;
    }
    // token name sets (the gate's level, restated so the report is complete)
    const oTokens = tokenConds(oRow);
    const vTokens = tokenConds(vRow);
    const tokenNames = new Set([...oTokens.keys(), ...vTokens.keys()]);
    for (const token of tokenNames) {
      const oConds = oTokens.get(token);
      const vConds = vTokens.get(token);
      if (!oConds || !vConds) {
        push({reading: `own.${prop}.tokens.${token}`, kind: 'semantic', aspect: 'token-presence',
          oracle: Boolean(oConds), vue: Boolean(vConds)});
        continue;
      }
      const diff = classifyCondDiff(oConds, vConds);
      if (!diff) continue;
      if (diff.kind === 'formatting') {
        push({reading: `own.${prop}.tokens.${token}`, aspect: 'token-conditions', ...diff});
        continue;
      }
      // Cond strings differ: structural-population when the state pieces on
      // both sides agree (the oracle's per-variant-combo replication and the
      // Vue base-rule-is-unconditional model differ only in attribute
      // population); semantic when a state condition genuinely differs.
      const oStates = new Set([...oConds].flatMap(expandHasDisjunctions).map(statePiecesOf));
      const vStates = new Set([...vConds].flatMap(expandHasDisjunctions).map(statePiecesOf));
      const statesMissing = [...oStates].filter(c => !vStates.has(c));
      const statesExtra = [...vStates].filter(c => !oStates.has(c));
      if (!statesMissing.length && !statesExtra.length) {
        push({reading: `own.${prop}.tokens.${token}`, aspect: 'token-conditions', kind: 'structural-population',
          oracle: [...oConds].slice(0, 4), vue: [...vConds].slice(0, 4)});
      } else {
        push({reading: `own.${prop}.tokens.${token}`, aspect: 'token-conditions', kind: 'semantic',
          missingStates: statesMissing, extraStates: statesExtra,
          oracle: [...oConds].slice(0, 6), vue: [...vConds].slice(0, 6)});
      }
    }
    // values
    const oValues = valueSet(oRow);
    const vValues = valueSet(vRow);
    const valueDiff = classifyValueDiff(oValues.set, vValues.set);
    if (valueDiff) {
      push({reading: `own.${prop}.values`, aspect: 'values', ...valueDiff,
        ...(oValues.capped && valueDiff.kind === 'semantic' ? {note: 'oracle values array is capped at 6 entries'} : {})});
    }
  }

  // ---- at table: condition -> resolved value ----
  // The engine consumes `at` by filtering conditions and collecting VALUES,
  // so the semantic unit is the distinct-value coverage per property. Cond
  // keys that differ only by variant-combo population are structural.
  const atProps = new Set([...Object.keys(oracleRec.at ?? {}), ...Object.keys(vueRec.at ?? {})]);
  for (const prop of atProps) {
    const oAt = oracleRec.at?.[prop] ?? {};
    const vAt = vueRec.at?.[prop] ?? {};
    const oByValue = new Map();
    const vByValue = new Map();
    for (const [cond, value] of Object.entries(oAt)) {
      const norm = normalizeCssValue(value);
      (oByValue.get(norm) ?? oByValue.set(norm, []).get(norm)).push(cond);
    }
    for (const [cond, value] of Object.entries(vAt)) {
      const norm = normalizeCssValue(value);
      (vByValue.get(norm) ?? vByValue.set(norm, []).get(norm)).push(cond);
    }
    const missingValues = [...oByValue.keys()].filter(v => !vByValue.has(v));
    const extraValues = [...vByValue.keys()].filter(v => !oByValue.has(v));
    if (missingValues.length || extraValues.length) {
      push({reading: `at.${prop}`, aspect: 'at-value-coverage', kind: 'semantic',
        missing: missingValues.slice(0, 4), extra: extraValues.slice(0, 4)});
      continue;
    }
    // Same value coverage: report the population-shape difference once per
    // property when the strict cond keys differ at all.
    const oKeys = new Set(Object.keys(oAt).map(normalizeCond));
    const vKeys = new Set(Object.keys(vAt).map(normalizeCond));
    const keysDiffer = [...oKeys].some(k => !vKeys.has(k)) || [...vKeys].some(k => !oKeys.has(k));
    if (keysDiffer) {
      push({reading: `at.${prop}`, aspect: 'at-condition-population', kind: 'structural-population',
        oracleKeys: Object.keys(oAt).length, vueKeys: Object.keys(vAt).length,
        sample: Object.keys(oAt).slice(0, 2)});
    }
  }

  // ---- inside: token -> properties ----
  const insideTokens = new Set([...Object.keys(oracleRec.inside ?? {}), ...Object.keys(vueRec.inside ?? {})]);
  for (const token of insideTokens) {
    const oProps = new Set(oracleRec.inside?.[token] ?? []);
    const vProps = new Set(vueRec.inside?.[token] ?? []);
    const missing = [...oProps].filter(p => !vProps.has(p));
    const extra = [...vProps].filter(p => !oProps.has(p));
    if (missing.length || extra.length) {
      push({reading: `inside.${token}`, aspect: 'inside-props', kind: 'semantic', missing, extra});
    }
  }

  // ---- held: token -> properties held inside ----
  const heldTokens = new Set([...Object.keys(oracleRec.held ?? {}), ...Object.keys(vueRec.held ?? {})]);
  for (const token of heldTokens) {
    const oProps = new Set(oracleRec.held?.[token] ?? []);
    const vProps = new Set(vueRec.held?.[token] ?? []);
    const missing = [...oProps].filter(p => !vProps.has(p));
    const extra = [...vProps].filter(p => !oProps.has(p));
    if (missing.length || extra.length) {
      push({reading: `held.${token}`, aspect: 'held-props', kind: 'semantic', missing, extra});
    }
  }
  return rows;
}

/** Full-report comparison over every part both censuses record. */
export function analyzeCensusDrift(oracle, vue) {
  const rows = [];
  const partNames = Object.keys(oracle.map ?? {}).filter(key => key in (vue.map ?? {}));
  let strictDifferingParts = 0;
  for (const part of partNames) {
    const partRows = comparePartReadings(part, oracle.map[part], vue.map[part]);
    if (partRows.length) strictDifferingParts++;
    rows.push(...partRows);
  }
  const counts = {formatting: 0, semantic: 0, 'structural-population': 0};
  const semanticByAspect = {};
  const semanticByPart = {};
  for (const row of rows) {
    counts[row.kind]++;
    if (row.kind === 'semantic') {
      semanticByAspect[row.aspect] = (semanticByAspect[row.aspect] ?? 0) + 1;
      semanticByPart[row.part] = (semanticByPart[row.part] ?? 0) + 1;
    }
  }
  return {
    generated: new Date().toISOString(),
    provenance: 'oracle-census.generated.json (fixed @astryxdesign/cli 0.7.17 partData) vs the Vue census (scripts/theme-editor-census-render.mjs)',
    normalization: [
      'whitespace removed entirely (StyleX minifies; the Vue flattened stylesheet keeps author spacing)',
      'zero lengths/units read as 0 (0px/0em/0%/0s == 0)',
      'number forms (.5 == 0.5, 1.50 == 1.5), hex colors lowercased',
      'oracle values is a flat array capped at 6; Vue keeps value->conditions — both read as value sets',
      'conditions compared piecewise (attr-group order and spacing are formatting)',
    ],
    counts: {
      partsCompared: partNames.length,
      partsWithDifferences: strictDifferingParts,
      totalDifferences: rows.length,
      ...counts,
    },
    semanticByAspect,
    semanticByPart: Object.fromEntries(Object.entries(semanticByPart).sort((a, b) => b[1] - a[1])),
    differences: rows,
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const {census, provenance} = await renderVueThemeCensus({cache: true});
  const oracle = loadOracleCensus();
  const report = analyzeCensusDrift(oracle, census);
  fs.mkdirSync(path.dirname(OUT), {recursive: true});
  fs.writeFileSync(OUT, `${JSON.stringify(report, null, 1)}\n`);
  const {counts} = report;
  console.log(`census drift: ${counts.partsCompared} parts compared, ${counts.partsWithDifferences} with reading differences`);
  console.log(`  formatting-only: ${counts.formatting}`);
  console.log(`  structural-population (documented census-model difference, non-semantic): ${counts['structural-population']}`);
  console.log(`  semantic:        ${counts.semantic}`);
  if (Object.keys(report.semanticByAspect).length) {
    console.log('  semantic by aspect:');
    for (const [aspect, count] of Object.entries(report.semanticByAspect).sort((a, b) => b[1] - a[1])) {
      console.log(`    ${aspect}: ${count}`);
    }
    console.log('  semantic by part (top 12):');
    for (const [part, count] of Object.entries(report.semanticByPart).slice(0, 12)) {
      console.log(`    ${part}: ${count}`);
    }
  }
  console.log(`report: ${path.relative(process.cwd(), OUT)} (census cache: ${provenance.cache})`);
}
