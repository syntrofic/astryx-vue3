#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Generator: oracle compile write shapes for the state-axis powerset cases
// the strict key/pseudo extraction cannot represent, probed through the
// pinned Astryx 0.7.17 compileTheme.
//
// oracle-state-axes.generated.json pins each accepted case's canonical state
// slot key and pseudo from the oracle's checkSetting. For most parts the
// compile of the probe row then writes exactly that one block, and the
// replay test reads key and pseudo off the write shape. A box-shadow probe
// in a pure hover or active state is different: Core rings those parts in
// box-shadow (an input's hover and focus rings), and the fixed compile
// mirrors the theme's write with each ringed set's focus look beside it
// (withRingStates in _settings.mjs), so the write shape holds the focus
// blocks of the base and status scopes beside the one keyed block. Those
// shapes are oracle truth the key/pseudo summary cannot hold, so this
// generator pins the whole write shape's digest for every accepted pure
// hover/active powerset case of the parts whose probe is box-shadow; the
// replay test compares the Vue compile's digest with them.
//
// Usage: node scripts/theme-editor-oracle-state-axes-shapes.mjs
// Output: scripts/theme-editor-preview/oracle-state-axes-shapes.generated.json
import fs from 'node:fs';
import path from 'node:path';
import {loadOracle, oracleVersion, oracleCommit, repositoryRoot, shapeDigest} from './theme-editor-oracle-harness.mjs';

const artifact = JSON.parse(fs.readFileSync(
  path.join(repositoryRoot, 'scripts/theme-editor-preview/oracle-state-axes.generated.json'), 'utf8'));
const out = path.join(repositoryRoot, 'scripts/theme-editor-preview/oracle-state-axes-shapes.generated.json');

const oracle = await loadOracle({base: 'none'});
const {settings: S, ctx} = oracle;

/** The whole write shape's digest of one probe row through the fixed compile. */
function oracleCompileDigest(row) {
  const data = {name: 'probe', mode: 'both', settings: [structuredClone(row)]};
  const compiled = S.compileTheme(ctx, data, oracle.base);
  return shapeDigest(compiled?.components ?? {});
}

const digests = {};
let count = 0;
for (const [part, record] of Object.entries(artifact.parts)) {
  if (record.probe[0] !== 'box-shadow') continue;
  for (const state of ['hover', 'active']) {
    const expected = record.cases[state];
    if (!expected?.a) continue;
    const row = {source: 'property', on: part, state, thing: record.probe[0], value: record.probe[1]};
    (digests[part] ??= {})[state] = oracleCompileDigest(row);
    count++;
  }
}

fs.writeFileSync(out, `${JSON.stringify({
  meta: {
    schema: 'oracle-state-axes-shapes-v1',
    oracle: oracleVersion,
    commit: oracleCommit,
    generated: new Date().toISOString(),
    cases: count,
    semantics: 'Whole components write-shape digest (normalizeShape/shapeDigest) of the oracle compile of each accepted pure hover/active powerset row of the parts whose state-axis probe is box-shadow: the cases whose write shape holds the ring-state focus blocks beside the keyed one.',
  },
  digests,
}, null, 2)}\n`);
console.log(`wrote ${out} with ${count} digests`);
