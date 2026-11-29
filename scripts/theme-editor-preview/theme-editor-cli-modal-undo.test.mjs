// `syntrofic theme editor undo` of a setting saved per-mode, with no --mode
// typed, byte-compared to what Astryx 0.7.17 prints and answers (probed
// against the oracle CLI and pinned here): one modal entry is picked
// outright; one per mode, a typed value picks the entry that holds it; a
// value none of them holds, or no value at all, is refused with the modal
// entries named. The oracle's `npx @astryxdesign/cli@0.7.17 experimental
// theme editor` prefix is the documented `syntrofic theme editor` here.
import assert from 'node:assert/strict';
import test from 'node:test';
import {runLocal, vueProject} from './theme-editor-cli-harness.mjs';

test('undo of a per-mode setting picks or refuses as the oracle does', async () => {
  const L = vueProject();
  await runLocal(L, ['new', 'brand']);
  await runLocal(L, ['set', 'brand', '--color-accent', 'red', '--mode', 'light']);

  // One modal entry only: the undo picks it, its mode named.
  const single = await runLocal(L, ['undo', 'brand', '--color-accent', '--json']);
  assert.equal(single.status, 0);
  assert.deepEqual(single.json.data.setting, {thing: '--color-accent', value: 'red', source: 'token', mode: 'light'});

  await runLocal(L, ['set', 'brand', '--color-accent', 'red', '--mode', 'light']);
  await runLocal(L, ['set', 'brand', '--color-accent', 'blue', '--mode', 'dark']);

  // One entry per mode and no value typed: refused, one undo each named.
  const both = await runLocal(L, ['undo', 'brand', '--color-accent', '--json']);
  assert.equal(both.status, 1);
  assert.equal(both.json.error, 'brand sets --color-accent for each mode on its own (light: red; dark: blue), so undo needs the one to remove: name its --mode. Nothing was changed.');
  assert.deepEqual(both.json.suggestions.map(s => s.name), [
    'syntrofic theme editor undo brand --color-accent --mode light',
    'syntrofic theme editor undo brand --color-accent --mode dark',
  ]);

  // The typed value picks the entry that holds it.
  const picked = await runLocal(L, ['undo', 'brand', '--color-accent', 'red', '--json']);
  assert.equal(picked.status, 0);
  assert.deepEqual(picked.json.data.setting, {thing: '--color-accent', value: 'red', source: 'token', mode: 'light'});

  // A value none of the modal entries holds is refused, the entries named
  // in settings order (light was re-saved, so it follows dark).
  await runLocal(L, ['set', 'brand', '--color-accent', 'red', '--mode', 'light']);
  const neither = await runLocal(L, ['undo', 'brand', '--color-accent', 'green', '--json']);
  assert.equal(neither.status, 1);
  assert.equal(neither.json.error, 'brand sets --color-accent for each mode on its own (dark: blue; light: red), not green. Nothing was changed.');
  assert.deepEqual(neither.json.suggestions.map(s => s.name), [
    'syntrofic theme editor undo brand --color-accent --mode dark',
    'syntrofic theme editor undo brand --color-accent --mode light',
  ]);
}, 600000);
