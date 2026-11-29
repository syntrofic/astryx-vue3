#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Generator: the metadata the pinned Astryx 0.7.17 editor attaches to every
// state-axis refusal, beyond its first line: the stable error code and the
// suggestions list (`refuse()` folds `run` lines in as {name, reason: "do
// this instead[: …]"} and `didYouMean` words as {name, reason: "did you
// mean"}), as checkSetting throws it, and as the `set` command shows it after
// vetSuggestions follows each suggested line through the same check.
//
// Cases: every nonempty state combination of every direct part (the 79
// explicit axes of oracle-state-axes.generated.json and the 213 parts whose
// axis is COMMON_STATES only), every nonempty combination of each explicit
// group's state union, and the committed spelling probes.
//
// Usage: node scripts/theme-editor-oracle-refusal-metadata.mjs
// Output: scripts/theme-editor-preview/oracle-refusal-metadata.generated.json
import fs from 'node:fs';
import path from 'node:path';
import {decodeRefusalLine, decodeSuggestion, encodeRefusalLine, encodeSuggestion, loadOracle, oracleCheck, oracleCommit, oracleVersion, repositoryRoot} from './theme-editor-oracle-harness.mjs';

const out = path.join(repositoryRoot, 'scripts/theme-editor-preview/oracle-refusal-metadata.generated.json');
const stateArtifact = JSON.parse(fs.readFileSync(
  path.join(repositoryRoot, 'scripts/theme-editor-preview/oracle-state-axes.generated.json'), 'utf8'));

const oracle = await loadOracle();
const {ctx, settings: S, tables, vet} = oracle;

function* subsets(states) {
  for (let size = 1; size <= states.length; size++) {
    const picked = [];
    function* pick(start) {
      if (picked.length === size) {
        yield [...picked];
        return;
      }
      for (let index = start; index <= states.length - (size - picked.length); index++) {
        picked.push(states[index]);
        yield* pick(index + 1);
        picked.pop();
      }
    }
    yield* pick(0);
  }
}

const groupProbe = {
  inputs: ['background-color', 'rgb(4 5 6)'],
  containers: ['background-color', 'rgb(4 5 6)'],
  menus: ['background-color', 'rgb(4 5 6)'],
  checks: ['background-color', 'rgb(4 5 6)'],
};

const data = {name: 'probe', like: 'neutral', mode: 'both', settings: []};
const parse = name => vet.readSetLine(name, 'probe');

// One record per probed part and property; each refused state maps to
// [first line, code, suggestions, vetted suggestions when they differ].
const records = new Map();
let refusals = 0;
let vettedDiffer = 0;
const codes = [];
let accepted = 0;
function probe(on, state, [thing, value], family) {
  const result = oracleCheck(oracle, {thing, value, on, state}, data);
  if (result.accepted) {
    accepted++;
    return;
  }
  const row = {on, state, thing, value};
  const encode = list => list.map(item => {
    const encoded = encodeSuggestion(item, 'probe', row, parse);
    const decoded = decodeSuggestion(encoded, 'probe', row);
    if (decoded.name !== item.name || decoded.reason !== item.reason) {
      throw new Error(`suggestion does not round-trip: ${JSON.stringify(item)} -> ${JSON.stringify(decoded)}`);
    }
    return encoded;
  });
  const vetted = vet.vetSuggestions(result.error, ctx, 'probe', structuredClone(data));
  const raw = encode(result.suggestions);
  const after = encode((vetted.suggestions ?? []).map(({name, reason}) => ({name, reason})));
  if (!codes.includes(result.code)) codes.push(result.code);
  const key = `${family}\0${on}\0${thing}\0${value}`;
  if (!records.has(key)) records.set(key, {f: family, on, probe: [thing, value], cases: {}});
  if (result.message.includes('§')) throw new Error(`refusal line holds the part marker: ${result.message}`);
  const line = encodeRefusalLine(result.message, on, state);
  if (decodeRefusalLine(line, on, state) !== result.message) throw new Error(`refusal line does not round-trip: ${result.message}`);
  const entry = [line, codes.indexOf(result.code), raw];
  if (JSON.stringify(after) !== JSON.stringify(raw)) {
    entry.push(after);
    vettedDiffer++;
  }
  records.get(key).cases[state] = entry;
  refusals++;
}

const started = Date.now();
const explicit = new Set(Object.keys(stateArtifact.parts));
for (const [on, record] of Object.entries(stateArtifact.parts)) {
  for (const state of Object.keys(record.cases)) probe(on, state, record.probe, 'axis');
}
for (const on of [...ctx.project.target.keys()].sort()) {
  if (explicit.has(on)) continue;
  for (const pieces of subsets(S.partStates(ctx, on))) probe(on, pieces.join('+'), ['opacity', '0.5'], 'common');
}
for (const [group, members] of Object.entries(tables.FAMILIES)) {
  if (!groupProbe[group]) continue;
  const union = [...new Set(members.filter(member => ctx.project.target.has(member))
    .flatMap(member => S.partStates(ctx, member)))];
  for (const pieces of subsets(union)) probe(group, pieces.join('+'), groupProbe[group], 'group');
}
for (const entry of stateArtifact.spelling) probe(entry.part, entry.state, stateArtifact.parts[entry.part].probe, 'spelling');

const list = [...records.values()];
const familyCount = family => list.filter(record => record.f === family)
  .reduce((total, record) => total + Object.keys(record.cases).length, 0);
const artifact = {
  meta: {
    schema: 'oracle-refusal-metadata-v1',
    oracle: oracleVersion,
    commit: oracleCommit,
    generator: 'scripts/theme-editor-oracle-refusal-metadata.mjs',
    refusals,
    accepted,
    families: Object.fromEntries(['axis', 'common', 'group', 'spelling'].map(family => [family, familyCount(family)])),
    vettedDiffer,
    codes,
    semantics: {
      records: 'One record per probed part (on), property probe [thing, value] and family (axis: the 79 explicit state axes; common: the 213 COMMON_STATES-only parts, every nonempty combination; group: each explicit group state union, every nonempty combination; spelling: the committed spelling probes). cases maps each refused --state to [m, code, s, v?].',
      fields: 'm first line without "Nothing was changed." (0: the painted-together refusal of that state on that part; else the line with "§" for the part name; decode with decodeRefusalLine); code an index into meta.codes; s the suggestions as checkSetting throws them; v the list the set command shows after vetSuggestions, only when it differs from s.',
      suggestions: 'Each suggestion is [reason, payload]: reason 0 "do this instead", 1 "did you mean", else the reason text; a payload object is the probed row (slug probe) as a set line with those flags changed (null removes one); a string payload is the line itself with "~" for "astryx experimental theme editor ". Decode with decodeSuggestion in scripts/theme-editor-oracle-harness.mjs; every entry was verified to round-trip at generation.',
    },
  },
  records: list,
};
fs.writeFileSync(out, `${JSON.stringify(artifact)}\n`);
console.log(`wrote ${path.relative(repositoryRoot, out)}: ${refusals} refusals over ${list.length} records (${accepted} accepted not stored) in ${Date.now() - started}ms; vetted differ ${vettedDiffer}`);
