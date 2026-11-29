// `syntrofic theme editor undo`'s input reading against the pinned
// Astryx 0.7.17 oracle: the one-argument thing+value split, pasted
// forms, a list of settings named (`corners, accent`), a value the
// theme holds typed as the thing, a swapped thing and value, and every
// scope-validation refusal, byte for byte.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {both, oracleAvailable, oracleProject, refusal, runLocal, runOracle, vueProject} from './theme-editor-cli-harness.mjs';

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

test('undo reads its input as the oracle reads it', {skip, timeout: 1500_000}, async t => {
  const O = oracleProject(t);
  const L = vueProject(t);
  assert.equal((await both(O, L, ['new', 'brand'])).local.status, 0);
  assert.equal((await both(O, L, ['new', 'sc'])).local.status, 0);
  // brand: three whole-theme dials. sc: a property on a part, a token,
  // and a property on a part in a state.
  await setBoth(O, L, ['set', 'brand', 'corners', 'pill']);
  await setBoth(O, L, ['set', 'brand', 'accent', 'red']);
  await setBoth(O, L, ['set', 'brand', 'spacing', 'roomy']);
  await setBoth(O, L, ['set', 'sc', 'padding', '4px', '--on', 'card']);
  await setBoth(O, L, ['set', 'sc', '--color-accent', '#123456']);
  await setBoth(O, L, ['set', 'sc', 'background-color', 'red', '--on', 'card', '--state', 'hover']);

  const mismatches = [];
  /** One refusal case: same status, same refusal envelope. */
  const check = async args => {
    const {oracle, local} = await both(O, L, [...args, '--json']);
    if (oracle.status !== local.status || JSON.stringify(refusal(oracle.json)) !== JSON.stringify(refusal(local.json))) {
      mismatches.push({args: args.join(' '), oracleStatus: oracle.status, localStatus: local.status, oracle: refusal(oracle.json), local: refusal(local.json) ?? local.stderr});
    }
  };
  /** One success case: same status, same action and setting; the undo mutates, so the setting is put back after. */
  const checkRemoval = async (args, restore) => {
    const {oracle, local} = await both(O, L, [...args, '--json']);
    const setting = x => x?.data?.setting && {thing: x.data.setting.thing, value: x.data.setting.value, source: x.data.setting.source, on: x.data.setting.on, state: x.data.setting.state};
    if (oracle.status !== local.status || oracle.json?.data?.action !== local.json?.data?.action || JSON.stringify(setting(oracle.json)) !== JSON.stringify(setting(local.json))) {
      mismatches.push({args: args.join(' '), oracleStatus: oracle.status, localStatus: local.status, oracle: {action: oracle.json?.data?.action, setting: setting(oracle.json), error: oracle.json?.error}, local: {action: local.json?.data?.action, setting: setting(local.json), error: local.json?.error ?? local.stderr}});
    }
    if (restore) await setBoth(O, L, restore);
  };

  // --- refusals: no state mutated ------------------------------------
  for (const args of [
    // A value the theme holds typed as the thing.
    ['undo', 'brand', 'pill'],
    ['undo', 'brand', 'roomy'],
    ['undo', 'brand', 'red'],
    ['undo', 'sc', '4px'],
    ['undo', 'sc', 'red'],
    // The thing and its value swapped.
    ['undo', 'brand', 'red', 'accent'],
    ['undo', 'brand', 'pill', 'corners'],
    // A value the setting does not hold.
    ['undo', 'brand', 'corners', 'round'],
    ['undo', 'brand', 'accent', 'blue'],
    ['undo', 'sc', 'padding', '8px', '--on', 'card'],
    ['undo', 'sc', '--color-accent', '#654321'],
    // A typo of a setting, near and not near.
    ['undo', 'brand', 'cornres'],
    ['undo', 'brand', 'corner'],
    ['undo', 'brand', 'acc'],
    ['undo', 'sc', 'padging 4px', '--on', 'card'],
    // A token or property the theme does not set.
    ['undo', 'brand', '--color-accent'],
    ['undo', 'brand', '--bogus-token'],
    ['undo', 'brand', 'headings'],
    // A CSS property needs a part.
    ['undo', 'brand', 'padding'],
    ['undo', 'brand', 'padding', '4px'],
    ['undo', 'sc', 'padding'],
    ['undo', 'sc', 'padding 4px'],
    ['undo', 'brand', 'all'],
    ['undo', 'brand', 'last'],
    // Scope validation, enriched by what the theme sets.
    ['undo', 'brand', 'corners', '--on', 'bogus-part'],
    ['undo', 'sc', 'padding', '--on', 'cards'],
    ['undo', 'brand', 'corners', '--state', 'hover'],
    ['undo', 'brand', 'accent', '--mode', 'drak'],
    // A scope the thing is not set in: the settings it has are named.
    ['undo', 'brand', 'accent red', '--mode', 'dark'],
    ['undo', 'brand', 'corners pill', '--on', 'card'],
    ['undo', 'sc', 'background-color', '--on', 'card'],
    // Several settings named, in every list shape.
    ['undo', 'brand', 'spacing roomy corners'],
    ['undo', 'brand', 'corners pill accent'],
    ['undo', 'brand', 'corners, accent'],
    ['undo', 'brand', 'corners and accent'],
    ['undo', 'brand', 'corners corners'],
    ['undo', 'brand', 'corners', 'corners'],
    ['undo', 'brand', 'red corners'],
    ['undo', 'brand', 'pill corners'],
  ]) await check(args);

  // --- removals: state mutated, then restored -------------------------
  await checkRemoval(['undo', 'brand', 'corners', 'pill'], ['set', 'brand', 'corners', 'pill']);
  await checkRemoval(['undo', 'brand', 'corners pill'], ['set', 'brand', 'corners', 'pill']);
  await checkRemoval(['undo', 'brand', '{"corners": "pill"}'], ['set', 'brand', 'corners', 'pill']);
  await checkRemoval(['undo', 'brand', 'corners: pill'], ['set', 'brand', 'corners', 'pill']);
  await checkRemoval(['undo', 'brand', 'corners= pill'], ['set', 'brand', 'corners', 'pill']);
  await checkRemoval(['undo', 'brand', 'Corners'], ['set', 'brand', 'corners', 'pill']);
  await checkRemoval(['undo', 'brand', 'accent', 'red'], ['set', 'brand', 'accent', 'red']);
  await checkRemoval(['undo', 'brand', 'spacing'], ['set', 'brand', 'spacing', 'roomy']);
  await checkRemoval(['undo', 'sc', 'padding', '--on', 'card'], ['set', 'sc', 'padding', '4px', '--on', 'card']);
  await checkRemoval(['undo', 'sc', 'padding', '4px', '--on', 'card'], ['set', 'sc', 'padding', '4px', '--on', 'card']);
  await checkRemoval(['undo', 'sc', '--color-accent'], ['set', 'sc', '--color-accent', '#123456']);
  await checkRemoval(['undo', 'sc', '--color-accent', '#123456'], ['set', 'sc', '--color-accent', '#123456']);
  await checkRemoval(['undo', 'sc', 'background-color', '--on', 'card', '--state', 'hover'], ['set', 'sc', 'background-color', 'red', '--on', 'card', '--state', 'hover']);

  assert.deepEqual(mismatches, []);
});
