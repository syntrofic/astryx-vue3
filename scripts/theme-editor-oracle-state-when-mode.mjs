#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Generator: state x --when x --mode interactions and explicit-group /
// auto-spread member fan-out write shapes, probed through the pinned Astryx
// 0.7.17 editor: checkSetting for the verdict and first line, compileTheme
// (built on no theme, as the Vue harness compiles) for the write shape.
//
// Sampling (exhaustive in when and mode, sampled in state):
//   direct  — every part with variant props × every single prop:value its
//             Core lists, one two-prop condition, an unknown value and an
//             unknown prop; × states {none, every single the part takes at
//             rest, its first accepted compound, one refused compound and
//             one refused single when it has them}; × mode {none, light,
//             dark}. The property is the first of background-color, color,
//             border-color the part takes at rest (else its state probe).
//   group   — inputs, containers, menus and checks × their shared paint
//             properties and box-shadow / border-radius / outline × every
//             member condition × states {none, each group single, two
//             compounds} × mode {none, light, dark}.
//   member  — each inputs and checks member × paint, edge, ring, radius,
//             padding, opacity and text properties × states {none, hover,
//             focus-within, disabled, checked} × mode {none, dark} × only.
//
// Usage: node scripts/theme-editor-oracle-state-when-mode.mjs
// Output: scripts/theme-editor-preview/oracle-state-when-mode.generated.json
import fs from 'node:fs';
import path from 'node:path';
import {loadOracle, normalizeShape, oracleCheck, oracleCommit, oracleVersion, repositoryRoot, shapeDigest} from './theme-editor-oracle-harness.mjs';

const out = path.join(repositoryRoot, 'scripts/theme-editor-preview/oracle-state-when-mode.generated.json');
const stateArtifact = JSON.parse(fs.readFileSync(
  path.join(repositoryRoot, 'scripts/theme-editor-preview/oracle-state-axes.generated.json'), 'utf8'));

const oracle = await loadOracle({base: 'none'});
const {ctx, settings: S, tables} = oracle;
const data = {name: 'probe', mode: 'both', settings: []};
const colorValue = 'rgb(1 2 3)';
const valueFor = {
  'background-color': colorValue, color: colorValue, 'border-color': colorValue,
  'border-width': '3px', 'border-style': 'dashed', 'border-radius': '5px', 'box-shadow': '0 1px 2px rgb(1 2 3)',
  outline: '2px solid rgb(1 2 3)', opacity: '0.5', 'padding-inline': '7px', height: '40px', background: colorValue,
};

const partIndex = [];
const partId = part => {
  if (!partIndex.includes(part)) partIndex.push(part);
  return partIndex.indexOf(part);
};

const codes = [];
const messageIndex = new Map();
function outcome(probe) {
  const result = oracleCheck(oracle, probe, data);
  if (!result.accepted) {
    if (result.message.includes('§')) throw new Error(`refusal line holds the part marker: ${result.message}`);
    if (!codes.includes(result.code)) codes.push(result.code);
    const line = result.message.split(probe.on).join('§');
    if (!messageIndex.has(line)) messageIndex.set(line, messageIndex.size);
    return {a: 0, m: messageIndex.get(line), c: codes.indexOf(result.code)};
  }
  const theme = S.compileTheme(ctx, {...data, settings: [result.setting]}, oracle.base);
  const shape = normalizeShape(theme.components);
  return {a: 1, h: shapeDigest(theme.components), t: Object.keys(shape).map(partId)};
}

const records = [];
function record(family, on, thing, value, cases) {
  const entries = [];
  for (const flags of cases) {
    entries.push([flags.when ?? null, flags.state ?? null, flags.mode ?? null, flags.only ? 1 : 0,
      outcome({thing, value, on, ...flags})]);
  }
  records.push({f: family, on, probe: [thing, value], cases: entries});
}

const restAccepts = (on, thing) => oracleCheck(oracle, {thing, value: valueFor[thing] ?? colorValue, on}, data).accepted;
const modes = [null, 'light', 'dark'];
const started = Date.now();

// Direct parts with variant props.
for (const on of [...ctx.project.target.keys()].sort()) {
  const variants = Object.entries(ctx.C.variantValues(on) ?? {}).filter(([, values]) => values.length);
  if (!variants.length) continue;
  const thing = ['background-color', 'color', 'border-color'].find(property => restAccepts(on, property)) ??
    stateArtifact.parts[on]?.probe?.[0] ?? 'opacity';
  const value = valueFor[thing] ?? stateArtifact.parts[on]?.probe?.[1] ?? '0.5';
  const whens = variants.flatMap(([prop, values]) => values.map(item => `${prop}:${item}`));
  if (variants.length > 1) whens.push(`${variants[1][0]}:${variants[1][1][0]}+${variants[0][0]}:${variants[0][1][0]}`);
  whens.push(`${variants[0][0]}:no-such-value`, 'no-such-prop:x');
  const states = S.partStates(ctx, on);
  const singles = states.filter(state => oracleCheck(oracle, {thing, value, on, state}, data).accepted);
  const refusedSingle = states.find(state => !singles.includes(state));
  const pairs = [];
  for (let first = 0; first < states.length; first++) {
    for (let second = first + 1; second < states.length; second++) pairs.push(`${states[first]}+${states[second]}`);
  }
  const acceptedPair = pairs.find(state => oracleCheck(oracle, {thing, value, on, state}, data).accepted);
  const refusedPair = pairs.find(state => !oracleCheck(oracle, {thing, value, on, state}, data).accepted);
  const sampled = [null, ...singles, acceptedPair, refusedPair, refusedSingle].filter((state, index, list) =>
    state !== undefined && list.indexOf(state) === index);
  const cases = [];
  for (const when of whens) for (const state of sampled) for (const mode of modes) cases.push({when, state, mode});
  record('direct', on, thing, value, cases);
}

// Explicit groups.
const groupProperties = {
  inputs: ['background-color', 'border-color', 'border-width', 'border-style', 'box-shadow', 'border-radius', 'outline'],
  containers: ['background-color', 'border-color', 'border-width', 'box-shadow', 'border-radius', 'background'],
  menus: ['background-color', 'border-color', 'border-width', 'box-shadow', 'border-radius', 'background'],
  checks: ['background-color', 'border-color', 'border-width', 'border-radius', 'color', 'opacity'],
};
for (const [group, properties] of Object.entries(groupProperties)) {
  const members = tables.FAMILIES[group].filter(member => ctx.project.target.has(member));
  const union = [...new Set(members.flatMap(member => S.partStates(ctx, member)))];
  const whens = [...new Set(members.flatMap(member => Object.entries(ctx.C.variantValues(member) ?? {})
    .flatMap(([prop, values]) => values.map(item => `${prop}:${item}`))))].sort();
  whens.push('no-such-prop:x');
  const states = [null, ...union, `${union[0]}+${union[1]}`, `${union.at(-2)}+${union.at(-1)}`];
  for (const thing of properties) {
    const cases = [];
    for (const when of [null, ...whens]) for (const state of states) for (const mode of modes) cases.push({when, state, mode});
    record('group', group, thing, valueFor[thing], cases);
  }
}

// Auto-spread members.
const memberProperties = ['background-color', 'border-color', 'border-width', 'border-style', 'border-radius',
  'box-shadow', 'outline', 'opacity', 'padding-inline', 'color', 'height'];
for (const group of tables.AUTO_SPREAD) {
  for (const on of tables.FAMILIES[group].filter(member => ctx.project.target.has(member))) {
    for (const thing of memberProperties) {
      const cases = [];
      for (const state of [null, 'hover', 'focus-within', 'disabled', ...(group === 'checks' ? ['checked'] : [])]) {
        for (const mode of [null, 'dark']) for (const only of [false, true]) cases.push({state, mode, only});
      }
      record('member', on, thing, valueFor[thing], cases);
    }
  }
}

const count = family => records.filter(item => item.f === family).reduce((total, item) => total + item.cases.length, 0);
const all = records.reduce((total, item) => total + item.cases.length, 0);
const accepted = records.reduce((total, item) => total + item.cases.filter(entry => entry[4].a).length, 0);
const artifact = {
  meta: {
    schema: 'oracle-state-when-mode-v1',
    oracle: oracleVersion,
    commit: oracleCommit,
    generator: 'scripts/theme-editor-oracle-state-when-mode.mjs',
    base: 'none (Core defaults), as the Vue harness compiles',
    cases: all,
    accepted,
    refused: all - accepted,
    families: {direct: count('direct'), group: count('group'), member: count('member')},
    codes,
    semantics: {
      cases: 'Each case is [when, state, mode, only, outcome]; outcome {a: 0, m an index into messages (the first line, "§" for the record part, without "Nothing was changed."), c an index into meta.codes} or {a: 1, h digest of the normalized compileTheme components (normalizeShape/shapeDigest in scripts/theme-editor-oracle-harness.mjs), t the parts written, as indexes into parts}.',
    },
  },
  parts: partIndex,
  messages: [...messageIndex.keys()],
  records,
};
fs.writeFileSync(out, `${JSON.stringify(artifact)}\n`);
console.log(`wrote ${path.relative(repositoryRoot, out)}: ${all} cases (${accepted} accepted) in ${Date.now() - started}ms; ${JSON.stringify(artifact.meta.families)}`);
