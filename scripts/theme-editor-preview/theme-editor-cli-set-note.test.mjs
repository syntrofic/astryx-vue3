// `syntrofic theme editor set`'s census-attribution note against the
// pinned Astryx 0.7.17 oracle: an accepted token setting says what the
// token feeds — the part's own properties under their conditions, the
// elements and parts inside it, the group fallback for a part with no
// compiled record, the mixed readers of a spread, the status twin, and
// the whole-theme chains for a token no part reads — printed both as the
// result setting's last key and in the notes array, byte for byte. Each
// case runs on a fresh theme, as the pinned probe did: the notes an
// accumulated build adds (the already-shows arm, the override arms) are
// a surface of their own outside this test. The fast replay of the whole
// matrix against the pinned oracle census lives in
// scripts/theme-editor-preview/theme-editor-set-note.test.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import {both, oracleAvailable, oracleProject, vueProject} from './theme-editor-cli-harness.mjs';

const skip = !oracleAvailable && 'the pinned @astryxdesign/cli 0.7.17 is not installed in .reference';

/** One case in both: same status, same setting object (key order included), same notes, byte for byte. */
async function checkNote(O, L, mismatches, args) {
  const {oracle, local} = await both(O, L, [...args, '--json']);
  const setting = j => JSON.stringify(j?.data?.setting ?? null);
  const notes = j => JSON.stringify(j?.data?.notes ?? null);
  const same = oracle.status === local.status &&
    setting(oracle.json) === setting(local.json) &&
    notes(oracle.json) === notes(local.json);
  if (!same) {
    mismatches.push({
      args: args.join(' '),
      oracle: {status: oracle.status, setting: oracle.json?.data?.setting ?? oracle.json?.error ?? oracle.stdout.slice(0, 200), notes: oracle.json?.data?.notes},
      local: {status: local.status, setting: local.json?.data?.setting ?? local.json?.error ?? local.stderr.slice(0, 300), notes: local.json?.data?.notes},
    });
  }
}

test('set prints the token census note as the oracle does', {skip, timeout: 2700_000}, async t => {
  const O = oracleProject(t);
  const L = vueProject(t);
  const mismatches = [];

  // One fresh theme per case, as the pinned probe ran them: each arm of
  // the note surface once — the plain feeds note, the inside enumeration,
  // every scope kind, a group and its mixed readers, the family fallback,
  // the status twin, the part with no compiled record, the whole-theme
  // chains and the non-token rows that carry no note.
  const cases = [
    [['--border-width', '2px', '--on', 'card']],
    [['--color-text-primary', '#111111', '--on', 'card']],
    [['--border-width', '2px', '--on', 'card', '--state', 'hover']],
    [['--color-accent', '#123456', '--on', 'card', '--when', 'variant:default']],
    [['--border-width', '2px', '--on', 'checkbox-indicator', '--only']],
    [['--spacing-2', '9px', '--on', 'inputs']],
    [['--color-text-primary', '#111111', '--on', 'inputs']],
    [['--color-accent', '#123456', '--on', 'card']],
    [['--color-error-muted', '#123456', '--on', 'banner']],
    [['--border-width', '2px', '--on', 'avatar-status-dot']],
    [['--color-accent', '#654321']],
    [['--color-text-info', '#123456']],
    [['--font-size-base', '14px']],
    [['--font-size-4xs', '9px']],
    [['--spacing-9', '40px']],
    [['--color-border-info', '#123456']],
    [['--duration-slow', '200ms']],
    [['corners', 'pill']],
    [['padding', '9px', '--on', 'card']],
  ];
  for (const [i, [thing, value, ...flags]] of cases.entries()) {
    const slug = `sn${i + 1}`;
    const made = await both(O, L, ['new', slug]);
    assert.equal(made.local.status, 0, made.local.stderr);
    assert.equal(made.oracle.status, 0, made.oracle.stderr);
    await checkNote(O, L, mismatches, ['set', slug, thing, value, ...flags]);
  }

  assert.deepEqual(mismatches, []);
});

test('the note survives an unchanged set and undo carries none', {skip, timeout: 900_000}, async t => {
  const O = oracleProject(t);
  const L = vueProject(t);
  await both(O, L, ['new', 'brand']);
  const mismatches = [];
  await checkNote(O, L, mismatches, ['set', 'brand', '--border-width', '2px', '--on', 'card']);
  // The same set again: the no-change note first, the census note after.
  await checkNote(O, L, mismatches, ['set', 'brand', '--border-width', '2px', '--on', 'card']);
  // Undo: the removed row prints without the output-only note.
  await checkNote(O, L, mismatches, ['undo', 'brand', '--border-width', '--on', 'card']);
  assert.deepEqual(mismatches, []);
});
