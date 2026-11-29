// `syntrofic theme editor set` against the pinned Astryx 0.7.17
// `astryx experimental theme editor set`: the enrichment arms of the
// editor's error readings — the order, thing-value and left-out readings
// of the words as typed, pasted objects and lines, the missing value, the
// typed dial verdicts and the vetted repairs — side by side.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {both, oracleAvailable, oracleProject, read, refusal, runLocal, runOracle, vueProject} from './theme-editor-cli-harness.mjs';

const skip = !oracleAvailable && 'the pinned @astryxdesign/cli 0.7.17 is not installed in .reference';

/** One refusal case in both, collected when the envelopes differ. */
async function checkCase(O, L, mismatches, args) {
  const {oracle, local} = await both(O, L, [...args, '--json']);
  const same = oracle.status === local.status && JSON.stringify(refusal(oracle.json)) === JSON.stringify(refusal(local.json));
  if (!same) {
    mismatches.push({
      args: args.join(' '),
      oracle: {status: oracle.status, ...refusal(oracle.json)},
      local: {status: local.status, ...(refusal(local.json) ?? {stderr: local.stderr.slice(0, 400)})},
    });
  }
}

/** One accepted-set case in both: the settings file must end the same. */
async function checkAccepted(O, L, mismatches, slug, args) {
  const {oracle, local} = await both(O, L, [...args, '--json']);
  if (oracle.status !== local.status) {
    mismatches.push({
      args: args.join(' '),
      oracle: {status: oracle.status, error: oracle.json?.error ?? oracle.stdout.slice(0, 200)},
      local: {status: local.status, error: local.json?.error ?? local.stderr.slice(0, 300)},
    });
    return;
  }
  if (oracle.status === 0) {
    const o = read(O, `themes/${slug}/${slug}.settings.json`);
    const l = read(L, `themes/${slug}/${slug}.settings.json`);
    const strip = x => {
      try {
        const d = JSON.parse(x);
        delete d.lifted;
        delete d.built;
        return JSON.stringify(d.settings);
      } catch {
        return x;
      }
    };
    if (strip(o) !== strip(l)) {
      mismatches.push({args: args.join(' '), oracleSettings: strip(o), localSettings: strip(l)});
    }
  }
}

test('set enriches the words as typed as the oracle does', {skip, timeout: 900_000}, async t => {
  const O = oracleProject(t);
  const L = vueProject(t);
  const made = await both(O, L, ['new', 'brand']);
  assert.equal(made.local.status, 0, made.local.stderr);
  assert.equal(made.oracle.status, 0, made.oracle.stderr);
  const mismatches = [];
  // The missing value, the theme left out, the order and the swap.
  for (const args of [
    ['set', 'corners', 'pill'],
    ['set', 'brand', 'corners'],
    ['set', 'font', 'Inter Tight'],
    ['set', 'corners', 'pill', 'brand'],
    ['set', '--color-accent', '#123457', 'brand'],
    ['set', 'brand', 'round', 'corners'],
    ['set', 'brand', 'neutral', 'base'],
  ]) {
    await checkCase(O, L, mismatches, args);
  }
  // Pasted objects and lines.
  for (const args of [
    ['set', 'brand', '{"corners": "pill", "accent": "red"}'],
    ['set', 'brand', '{"corners": "pill"}'],
    ['set', 'brand', '{}'],
    ['set', 'brand', '{"thing": "corners", "value": "pill", "source": "dial"}'],
    ['set', 'brand', '[{"thing": "corners", "value": "pill"}, {"thing": "accent", "value": "red"}]'],
    ['set', 'brand', '"corners": "pill", "accent": "red"'],
    ['set', 'brand', 'corners: pill\naccent: red'],
  ]) {
    await checkCase(O, L, mismatches, args);
  }
  assert.deepEqual(mismatches, []);
});

test('set reads dial values as the oracle reads them', {skip, timeout: 900_000}, async t => {
  const O = oracleProject(t);
  const L = vueProject(t);
  await both(O, L, ['new', 'brand']);
  const mismatches = [];
  // Refusals: the pipe-form dial words, the readings a refusal carries.
  for (const args of [
    ['set', 'brand', 'spacing', 'bogus'],
    ['set', 'brand', 'corners', 'bogus'],
    ['set', 'brand', 'corners', 'rounded'],
    ['set', 'brand', 'corners', '8'],
    ['set', 'brand', 'surfaces', 'bogus'],
    ['set', 'brand', 'buttons', 'bogus'],
    ['set', 'brand', 'type', 'bogus'],
    ['set', 'brand', 'headings', 'bogus'],
    ['set', 'brand', 'headings', 'bold tight'],
    ['set', 'brand', 'text-size', 'bogus'],
    ['set', 'brand', 'text-size', '9'],
    ['set', 'brand', 'text-size', '33'],
    ['set', 'brand', 'base', 'bogus'],
    ['set', 'brand', 'mode', 'bogus'],
    ['set', 'brand', 'accent', 'bogus-color'],
    ['set', 'brand', '--color-accent', 'bogus-color'],
    ['set', 'brand', '--bogus-token', 'red'],
    ['set', 'brand', 'bogus-thing', 'red'],
    ['set', 'brand', 'padding', '4px'],
    ['set', 'brand', 'corners', 'pill', '--on', 'bogus-part'],
    ['set', 'brand', 'vibrancy', '50'],
  ]) {
    await checkCase(O, L, mismatches, args);
  }
  assert.deepEqual(mismatches, []);
});

test('set normalizes accepted dial values as the oracle does', {skip, timeout: 900_000}, async t => {
  const O = oracleProject(t);
  const L = vueProject(t);
  await both(O, L, ['new', 'brand']);
  const mismatches = [];
  // Each accepted value is written to a fresh theme pair, so one theme's
  // state never shadows another reading.
  let n = 0;
  for (const [thing, value] of [
    ['text-size', '16px'],
    ['text-size', '16'],
    ['spacing', 'COMPACT'],
    ['corners', 'PILL'],
    ['font', 'INTER'],
    ['font', 'Inter'],
  ]) {
    n += 1;
    const slug = `t${n}`;
    const made = await both(O, L, ['new', slug]);
    assert.equal(made.local.status, 0, made.local.stderr);
    assert.equal(made.oracle.status, 0, made.oracle.stderr);
    await checkAccepted(O, L, mismatches, slug, ['set', slug, thing, value]);
  }
  assert.deepEqual(mismatches, []);
});
