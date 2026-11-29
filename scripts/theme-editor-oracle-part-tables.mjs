#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Generator: the pinned Astryx 0.7.17 editor's per-part condition and
// drawn-alike tables, read from its theming targets and census:
//   parts   — every target's props (target.props) and the values each of
//             its conditions takes (C.variantValues), as `set --when` and
//             the group condition check read them;
//   rest    — for each member of the auto-spread groups (inputs, checks),
//             each property's resting census values (the `at` rules with no
//             state), joined as drawnAlike compares them;
//   families — the explicit group members;
//   lines   — drawsLine's census: the rules that draw each line width;
//   spread  — partsOf's border and fill parts for each group member;
//   innerText — innerTextTokens: the text tokens a color on the part also sets;
//   mediaText — parts on a media surface with no color of their own;
//   noEffect — the no-effect state census for each part (see below);
//   colorLonghands — the CSS properties ending in -color (cssProperties).
// The Vue compile reads this file (theme-editor-component-settings.mjs).
//
// Usage: node scripts/theme-editor-oracle-part-tables.mjs
// Output: scripts/theme-editor-preview/oracle-part-tables.generated.json
import fs from 'node:fs';
import path from 'node:path';
import {loadOracle, oracleCommit, oracleVersion, repositoryRoot} from './theme-editor-oracle-harness.mjs';

const out = path.join(repositoryRoot, 'scripts/theme-editor-preview/oracle-part-tables.generated.json');
const oracle = await loadOracle({base: 'none'});
const {ctx, tables, settings: S} = oracle;

const parts = {};
for (const key of [...ctx.project.target.keys()].sort()) {
  const target = ctx.project.target.get(key);
  parts[key] = {props: [...(target.props ?? [])], variants: ctx.C.variantValues(key) ?? {}};
}

// drawnAlike's resting reading of one property on one part.
const restOf = (part, prop) => {
  const at = ctx.C.MAP[part]?.at?.[prop];
  if (!at) return null;
  const values = Object.entries(at).filter(([condition]) => !/:/.test(condition)).map(([, value]) => String(value).trim());
  return values.length ? [...new Set(values)].sort().join(' | ') : null;
};
const rest = {};
for (const group of tables.AUTO_SPREAD) {
  for (const member of tables.FAMILIES[group].filter(item => ctx.project.target.has(item))) {
    const props = Object.keys(ctx.C.MAP[member]?.at ?? {}).sort();
    rest[member] = Object.fromEntries(props.map(prop => [prop, restOf(member, prop)]).filter(([, value]) => value != null));
  }
}
const families = Object.fromEntries(Object.entries(tables.FAMILIES).map(([group, members]) =>
  [group, members.filter(member => ctx.project.target.has(member))]));

// drawsLine's census: for each part, each line width the census records,
// the rule selectors that draw it (a width other than 0).
const widthKeys = ['border-width', ...['top', 'right', 'bottom', 'left'].map(side => `border-${side}-width`), 'outline-width'];
const lines = {};
for (const key of Object.keys(parts)) {
  const at = ctx.C.MAP[key]?.at ?? {};
  const drawn = Object.fromEntries(widthKeys.map(width => [width, Object.entries(at[width] ?? {})
    .filter(([, value]) => !/^\s*0(?:px)?\s*$/.test(String(value))).map(([selector]) => selector)])
    .filter(([, selectors]) => selectors.length));
  if (Object.keys(drawn).length) lines[key] = drawn;
}
// partsOf's spread for a border or a fill on a group member: the parts that
// draw its edges and paint its box (a date and time field's two boxes).
const spread = {};
for (const member of new Set(Object.values(families).flat())) {
  spread[member] = {border: S.borderParts(ctx, member), fill: S.fillParts(ctx, member)};
}
// A color set on a part also goes into the text tokens Core's elements
// inside it read for their own text (innerTextTokens), and on a part drawn
// on a media surface with no color of its own into --color-on-dark/light.
const innerText = {};
const mediaText = [];
for (const key of Object.keys(parts)) {
  const tokens = S.innerTextTokens(ctx.C, key);
  if (tokens.length) innerText[key] = tokens;
  if (ctx.C.MAP[key]?.media && !ctx.C.MAP[key]?.own?.color) mediaText.push(key);
}
// The no-effect state census checkSetting reads for each part a row reaches
// (partsOf): the part's own state keys, whether its own styles are empty,
// key on a state, take focus, and whether its component takes a disabled
// prop or holds content; the focus state its styles key on; the input it
// is drawn under. The predicate is the fixed one, written out once here.
const noEffect = {};
for (const key of Object.keys(parts)) {
  const own = ctx.C.MAP[key]?.own ?? {};
  const json = JSON.stringify(own);
  const docs = S.partComponentDocs(ctx, key);
  const marks = (name, doc) => {
    const at = doc?.importPath?.split('/').pop();
    const file = at && ctx.project.coreDir ? path.join(ctx.project.coreDir, 'dist', at, `${name}.js`) : null;
    try {
      return file ? fs.readFileSync(file, 'utf8').includes('aria-disabled') : false;
    } catch {
      return false;
    }
  };
  const disables = docs.some(({name, doc}) => Object.keys(doc.props ?? {}).some(prop => /disabled/i.test(prop)) || marks(name, doc));
  const holdsContent = docs.some(({doc}) => Object.entries(doc.props ?? {}).some(([prop, value]) =>
    prop === 'children' || /\bReact(Node|Element)\b/.test(String(value?.type ?? ''))));
  const keyed = state => json.includes(`:${state}`);
  const focusable = /:focus(?!-within)/.test(json);
  const states = ctx.project.target.get(key)?.states ?? [];
  const bare = Object.keys(own).length === 0;
  const dead = Object.fromEntries(['disabled', 'focus', 'focus-visible', 'focus-within', 'active'].map(state => [state,
    !states.includes(state) && (
      (bare && !(state === 'focus-within' && holdsContent)) ||
      ((state === 'focus' || state === 'focus-visible') && !focusable) ||
      (state === 'disabled' && !keyed('disabled') && !json.includes('aria-disabled') && !disables) ||
      (state === 'active' && !keyed('active')) ||
      (state === 'focus-within' && !keyed('focus-within') && !focusable && !holdsContent))]));
  noEffect[key] = {
    dead: Object.keys(dead).filter(state => dead[state]),
    ...(bare ? {bare: true} : {}),
    ...(keyed('focus-within') ? {within: true} : {}),
    ...(S.focusStateOf(ctx, key) ? {focusState: S.focusStateOf(ctx, key)} : {}),
    ...(ctx.C.MAP[key]?.underInput != null ? {underInput: ctx.C.MAP[key].underInput} : {}),
    ...(Object.keys(ctx.C.MAP[key]?.inline?.[''] ?? {}).length ? {inline: ctx.C.MAP[key].inline['']} : {}),
  };
}
const {cssProperties} = await import(path.join(oracle.api, '_css.mjs'));
const colorLonghands = [...cssProperties()].filter(property => property.endsWith('-color')).sort();

// The census-driven property checks and write models read more of the fixed
// project than the conditions above: each target's runtime states and state
// values (stateSlot), Core's derived variable registry (the padding and
// corner models), the variables Core reads inside calc() (where only one
// length works), the values Core gives its private shadow-layer variables
// (withCoreShadowLayers' elevation reading), the property groups
// (groupOfProp), and the color prop each text part's doc declares (the
// color-prop refusal). All of it is fixed-oracle data, extracted once here.
const targetExtra = {};
for (const key of [...ctx.project.target.keys()].sort()) {
  const target = ctx.project.target.get(key);
  targetExtra[key] = {
    states: [...(target.states ?? [])],
    ...(target.stateValues && Object.keys(target.stateValues).length ? {stateValues: target.stateValues} : {}),
    ...(target.component ? {component: target.component} : {}),
  };
}
const partsModule = await import(path.join(oracle.api, '_parts.mjs'));
const calcVarsList = [...partsModule.calcVars(ctx.project)].sort();
// The private variables whose values withCoreShadowLayers reads: every one a
// census box-shadow rule references.
const shadowLayerVars = new Set();
for (const record of Object.values(ctx.C.MAP)) {
  for (const value of Object.values(record?.at?.['box-shadow'] ?? {})) {
    for (const layer of String(value).split(',')) {
      const name = /var\(\s*(--_[a-z0-9-]+)/.exec(layer)?.[1];
      if (name) shadowLayerVars.add(name);
    }
  }
}
const shadowVarValues = {};
for (const name of [...shadowLayerVars].sort()) {
  shadowVarValues[name] = partsModule.coreVarValues(ctx.project, name);
}
// The color prop each COLOR_PROP_PARTS part's doc declares (type and
// default), for colorPropDefaults.
const colorPropDocs = {};
for (const key of tables.COLOR_PROP_PARTS) {
  const docs = S.partComponentDocs(ctx, key);
  const doc = docs.map(d => d.doc.props?.color).find(Boolean);
  if (doc) colorPropDocs[key] = {type: String(doc.type ?? ''), ...(doc.default != null ? {default: String(doc.default)} : {})};
}
const groups = Object.fromEntries(Object.entries(tables.GROUPS).map(([group, list]) => [group, [...list]]));
let derived = {};
try {
  derived = ctx.derived ?? {};
} catch {
  derived = {};
}
// JSON-safe copies (the registry is plain data already).
const artifactExtra = {
  targetExtra,
  derived: JSON.parse(JSON.stringify(derived)),
  calcVars: calcVarsList,
  shadowVarValues,
  colorPropDocs,
  groups,
  wrappedParts: JSON.parse(JSON.stringify(tables.WRAPPED_PARTS ?? {})),
  cardLike: [...(tables.CARD_LIKE ?? [])],
  colorPropParts: [...(tables.COLOR_PROP_PARTS ?? [])],
  commonStates: [...(tables.COMMON_STATES ?? [])],
};

const artifact = {
  meta: {
    schema: 'oracle-part-tables-v1',
    oracle: oracleVersion,
    commit: oracleCommit,
    generator: 'scripts/theme-editor-oracle-part-tables.mjs',
    parts: Object.keys(parts).length,
    autoSpread: tables.AUTO_SPREAD,
  },
  parts,
  families,
  rest,
  lines,
  spread,
  innerText,
  mediaText,
  noEffect,
  colorLonghands,
  ...artifactExtra,
};
fs.writeFileSync(out, `${JSON.stringify(artifact)}\n`);
console.log(`wrote ${path.relative(repositoryRoot, out)}: ${Object.keys(parts).length} parts, ${Object.keys(rest).length} auto-spread members`);
