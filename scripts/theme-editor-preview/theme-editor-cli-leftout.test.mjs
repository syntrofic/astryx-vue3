// `syntrofic theme editor set`'s leftOut notes against the pinned
// Astryx 0.7.17 oracle: what a whole-theme corners or --border-width
// change leaves out, with the lines that reach it — the parts drawn as
// pills (they read --radius-full), the surfaces that draw no border or a
// fixed line of their own (each framed per variant that draws a box),
// the dividers whose rules move with the width, the boxes drawn only
// when selected and the indicator lines — byte for byte, with the
// scoping gates (a scoped set leaves no note, a whole-theme
// --radius-full setting or a border line already there shrinks or
// suppresses the lists) and undo's empty list.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {both, oracleAvailable, oracleProject, runLocal, runOracle, vueProject} from './theme-editor-cli-harness.mjs';

const skip = !oracleAvailable && 'the pinned @astryxdesign/cli 0.7.17 is not installed in .reference';

/** The oracle's `set` with any arguments, and the same settings and history saved and built here. */
async function setBoth(O, L, args) {
  const o = await runOracle(O, args);
  assert.equal(o.status, 0, o.stderr);
  const slug = args[1];
  for (const f of [`${slug}.settings.json`, `${slug}.history.json`]) {
    fs.copyFileSync(path.join(O, 'themes', slug, f), path.join(L, 'themes', slug, f));
  }
  const built = await runLocal(L, ['compile', slug]);
  assert.equal(built.status, 0, built.stderr);
}

/** Make a theme of one name in both projects. */
async function newBoth(O, L, slug) {
  const made = await both(O, L, ['new', slug]);
  assert.equal(made.local.status, 0, made.local.stderr);
  assert.equal(made.oracle.status, 0, made.oracle.stderr);
}

/** One case in both: same status, same leftOut, byte for byte. */
async function checkLeftOut(O, L, mismatches, args) {
  const {oracle, local} = await both(O, L, [...args, '--json']);
  const same = oracle.status === local.status &&
    JSON.stringify(oracle.json?.data?.leftOut ?? null) === JSON.stringify(local.json?.data?.leftOut ?? null);
  if (!same) {
    mismatches.push({
      args: args.join(' '),
      oracle: {status: oracle.status, leftOut: oracle.json?.data?.leftOut ?? oracle.json?.error ?? oracle.stdout.slice(0, 200)},
      local: {status: local.status, leftOut: local.json?.data?.leftOut ?? local.json?.error ?? local.stderr.slice(0, 300)},
    });
  }
}

test('set names what a whole-theme change leaves out as the oracle does', {skip, timeout: 1500_000}, async t => {
  const O = oracleProject(t);
  const L = vueProject(t);
  const mismatches = [];

  // --- the whole-theme notes, one fresh theme each ----------------------
  // corners square/0px: the pill note. corners pill: none. --border-width
  // wider, zero and Core's own width: the frames, dividers, selected boxes
  // and indicator lines each in their arm.
  const baseCases = [
    ['corners', 'square'],
    ['corners', '0px'],
    ['corners', 'pill'],
    ['--border-width', '2px'],
    ['--border-width', '0px'],
    ['--border-width', '1px'],
  ];
  for (const [i, [thing, value]] of baseCases.entries()) {
    const slug = `lo${i + 1}`;
    await newBoth(O, L, slug);
    await checkLeftOut(O, L, mismatches, ['set', slug, thing, value]);
  }

  // --- the scoping gates: a scoped set leaves no note --------------------
  // (lo1 holds corners square; a scoped row beside it changes no gate. The
  // scoped token-on-part cases run here end to end: card reads --border-width
  // in the census (its border-width and the padding that subtracts it), which
  // the scope check reads as the fixed editor's checkTokenOn does; the same
  // cases are replayed byte for byte in scripts/theme-editor-leftout.test.mjs.)
  for (const args of [
    ['set', 'lo1', 'corners', 'square', '--on', 'card'],
    ['set', 'lo1', 'corners', '0px', '--when', 'variant:primary', '--on', 'button'],
    ['set', 'lo1', '--border-width', '3px', '--on', 'card'],
    ['set', 'lo1', '--border-width', '3px', '--state', 'hover', '--on', 'card'],
  ]) {
    await checkLeftOut(O, L, mismatches, args);
  }

  // --- a whole-theme --radius-full suppresses the pill note (lo7); --------
  // --- one scoped on a part does not (lo8) ---------------------------------
  await newBoth(O, L, 'lo7');
  await setBoth(O, L, ['set', 'lo7', '--radius-full', '0px']);
  await checkLeftOut(O, L, mismatches, ['set', 'lo7', 'corners', 'square']);
  await newBoth(O, L, 'lo8');
  await setBoth(O, L, ['set', 'lo8', '--radius-full', '0px', '--on', 'badge']);
  await checkLeftOut(O, L, mismatches, ['set', 'lo8', 'corners', 'square']);

  // --- a border line already there shrinks the lists -----------------------
  for (const [slug, setup] of [
    // A border on a surface covers it: the frames no longer name it.
    ['lo9', ['set', 'lo9', 'border', '1px solid red', '--on', 'dialog']],
    // A divider pinned at its own width keeps the note's list shorter.
    ['lo10', ['set', 'lo10', '--border-width', '1px', '--on', 'divider']],
    // A border on the selected state of a box covers it there.
    ['lo11', ['set', 'lo11', 'border', '1px solid red', '--on', 'side-nav-item', '--state', 'selected']],
    // An indicator line's thickness already set takes it out of the note.
    ['lo12', ['set', 'lo12', 'width', '2px', '--on', 'outline-indicator']],
  ]) {
    await newBoth(O, L, slug);
    await setBoth(O, L, setup);
  }
  await checkLeftOut(O, L, mismatches, ['set', 'lo9', '--border-width', '2px']);
  await checkLeftOut(O, L, mismatches, ['set', 'lo10', '--border-width', '2px']);
  await checkLeftOut(O, L, mismatches, ['set', 'lo11', '--border-width', '2px']);
  await checkLeftOut(O, L, mismatches, ['set', 'lo12', '--border-width', '3px']);

  // --- the note stands on a change that changed nothing (lo1 is square) -----
  await checkLeftOut(O, L, mismatches, ['set', 'lo1', 'corners', 'square']);

  // --- undo never leaves a note ----------------------------------------------
  await newBoth(O, L, 'lo13');
  await setBoth(O, L, ['set', 'lo13', 'corners', 'square']);
  await checkLeftOut(O, L, mismatches, ['undo', 'lo13', 'corners']);

  assert.deepEqual(mismatches, []);
});
