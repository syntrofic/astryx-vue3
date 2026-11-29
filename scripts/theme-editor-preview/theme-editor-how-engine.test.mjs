// Copyright (c) Meta Platforms, Inc. and affiliates.
// The local theme engine `theme editor how` checks its suggested commands
// with (scripts/theme-editor-how-local.mjs: each step compiled by the Vue
// settings compiler, before and after) against the fixed oracle's own
// verdicts for the same steps, as oracle-how.generated.json recorded them
// for an app with no editor theme (`set`'s checkSetting plus the build
// compare): the verdict (accepted or refused), the refusal's words, and
// the states set takes on each part. The local engine is a stand-in until
// the `set` port's check replaces it, so the agreement is reported and held
// to a floor, never claimed whole.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {test} from 'node:test';
import {ARTIFACT} from '../theme-editor-oracle-how.mjs';
import {localHowHost} from '../theme-editor-how-local.mjs';

const artifact = JSON.parse(fs.readFileSync(ARTIFACT, 'utf8'));
const stepsOf = key =>
  JSON.parse(key).map(([verb, thing, value, on, when, state, mode, only]) => ({
    verb, thing, ...(value != null ? {value} : {}), ...(on != null ? {on} : {}), ...(when != null ? {when} : {}),
    ...(state != null ? {state} : {}), ...(mode != null ? {mode} : {}), ...(only ? {only: true} : {}),
  }));

test('the local engine agrees with the fixed oracle on the steps how suggests (reported, held to a floor)', async () => {
  const host = await localHowHost({cwd: process.cwd()});
  const ctx = await host.context();
  const data = {name: 'my-theme', like: 'neutral', mode: 'both', settings: []};
  const theme = await ctx.engine.theme('my-theme', data, {exists: false});
  const checks = artifact.scenarios.none.checks['my-theme'];
  let verdict = 0;
  let words = 0;
  const disagree = [];
  for (const [key, expected] of Object.entries(checks)) {
    const got = theme.check(stepsOf(key));
    if (got.ok === expected.ok) {
      verdict++;
      if (got.ok || got.why === expected.why) words++;
      else disagree.push(`${key}: why "${got.why}" (oracle "${expected.why}")`);
    } else disagree.push(`${key}: ${got.ok ? 'accepted' : `refused (${got.why})`}, oracle ${expected.ok ? 'accepts' : `refuses (${expected.why})`}`);
  }
  const settable = artifact.scenarios.none.settable['my-theme'];
  let states = 0;
  const stateDiffs = [];
  for (const [part, expected] of Object.entries(settable)) {
    const got = theme.settableStates(part);
    if (JSON.stringify(got) === JSON.stringify(expected)) states++;
    else stateDiffs.push(`${part}: ${got.join(',')} (oracle ${expected.join(',')})`);
  }
  const n = Object.keys(checks).length;
  const m = Object.keys(settable).length;
  console.log(JSON.stringify({checks: n, verdictAgrees: verdict, wordsAgree: words, parts: m, statesAgree: states,
    disagree: disagree.slice(0, 12), stateDiffs: stateDiffs.slice(0, 12)}, null, 1));
  // The floors are the agreement measured when the local engine landed
  // (607 of 863 verdicts, 249 of 291 parts' states): most disagreements are
  // direct properties the Vue settings compiler takes only on its curated
  // parts, and states the fixed check refuses where Core never paints them.
  assert.ok(verdict / n >= 0.68, `verdicts agree on ${verdict} of ${n}`);
  assert.ok(states / m >= 0.84, `settable states agree on ${states} of ${m}`);
});
