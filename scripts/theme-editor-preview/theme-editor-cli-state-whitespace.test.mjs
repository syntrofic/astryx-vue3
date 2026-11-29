// `set --state` whitespace at the real CLI boundary, against pinned
// Astryx 0.7.17: raw whitespace is preserved in the typed one-at-a-time
// refusal, while one whitespace respelling of a single state is accepted
// and saved in canonical dashed form.
import assert from 'node:assert/strict';
import test from 'node:test';
import {both, oracleAvailable, oracleProject, read, refusal, vueProject} from './theme-editor-cli-harness.mjs';

const skip = !oracleAvailable && 'the pinned @astryxdesign/cli 0.7.17 is not installed in .reference';

test('set preserves raw whitespace in state refusals and saves canonical state spelling', {skip, timeout: 180_000}, async t => {
  const O = oracleProject(t);
  const L = vueProject(t);
  for (const args of [['new', 'brand'], ['compile', 'brand']]) {
    const {local} = await both(O, L, args);
    assert.equal(local.status, 0, local.stderr);
  }

  const bad = await both(O, L, ['set', 'brand', 'opacity', '0.5', '--on', 'button', '--state', 'hover  focus-visible', '--json']);
  assert.equal(bad.oracle.status, bad.local.status);
  assert.notEqual(bad.local.status, 0);
  assert.deepEqual(refusal(bad.local.json), refusal(bad.oracle.json));
  assert.equal(read(O, 'themes/brand/brand.settings.json'), read(L, 'themes/brand/brand.settings.json'));

  const good = await both(O, L, ['set', 'brand', 'opacity', '0.5', '--on', 'button', '--state', 'focus visible', '--json']);
  assert.equal(good.oracle.status, 0, good.oracle.stderr);
  assert.equal(good.local.status, 0, good.local.stderr);
  assert.equal(good.oracle.json?.data?.setting?.state, 'focus-visible');
  assert.equal(good.local.json?.data?.setting?.state, 'focus-visible');
  assert.equal(
    JSON.parse(read(L, 'themes/brand/brand.settings.json')).settings.at(-1).state,
    JSON.parse(read(O, 'themes/brand/brand.settings.json')).settings.at(-1).state,
  );
  assert.equal(JSON.parse(read(L, 'themes/brand/brand.settings.json')).settings.at(-1).state, 'focus-visible');
});
