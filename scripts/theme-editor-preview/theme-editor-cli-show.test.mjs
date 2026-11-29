// `syntrofic theme editor show` against the pinned Astryx 0.7.17
// `astryx experimental theme editor show`, side by side in a React and a
// Vue app, the oracle read through the documented substitutions.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {both, oracleAvailable, oracleProject, refusal, runLocal, runOracle, vueProject} from './theme-editor-cli-harness.mjs';

const skip = !oracleAvailable && 'the pinned @astryxdesign/cli 0.7.17 is not installed in .reference';

/** The oracle's `set`, and the same settings and undo step saved and built here (the `set` port is another module's). */
async function setBoth(O, L, slug, thing, value) {
  const o = await runOracle(O, ['set', slug, thing, value]);
  assert.equal(o.status, 0, o.stderr);
  for (const f of [`${slug}.settings.json`, `${slug}.history.json`]) {
    fs.copyFileSync(path.join(O, 'themes', slug, f), path.join(L, 'themes', slug, f));
  }
  const built = await runLocal(L, ['compile', slug]);
  assert.equal(built.status, 0, built.stderr);
}

// The fields show reports the same way; `sheetComponents` and `skipped`
// count each framework's own sheet and pages, and the census-based misses
// and part values are not ported.
const FIELDS = ['theme', 'like', 'mode', 'settings', 'notes', 'resolved', 'vibrancy', 'colors', 'problems', 'openProblems', 'preview', 'previewStale', 'sheet', 'pictures', 'pictureProblem', 'wiring'];
const differing = (o, l) => Object.fromEntries(FIELDS.filter(k => JSON.stringify(o[k]) !== JSON.stringify(l[k])).map(k => [k, {oracle: o[k], local: l[k]}]));

test('show of a fresh and of an edited theme reports the oracle\'s settings, values and problems', {skip, timeout: 600_000}, async t => {
  const O = oracleProject(t);
  const L = vueProject(t);
  const made = await both(O, L, ['new', 'brand']);
  assert.equal(made.local.status, 0, made.local.stderr);
  let {oracle, local} = await both(O, L, ['show', 'brand', '--json']);
  assert.equal(local.status, 0, local.stderr);
  assert.equal(local.json.type, 'themeEdit.show');
  assert.deepEqual(differing(oracle.json.data, local.json.data), {});
  assert.equal(local.json.data.colorFiles, null);
  assert.ok(fs.existsSync(path.join(L, 'themes/brand/sheet.html')));
  assert.match(fs.readFileSync(path.join(L, 'themes/brand/sheet.html'), 'utf8'), /<!-- astryx: sheet of build [0-9a-f]{16} -->\n$/);

  await setBoth(O, L, 'brand', 'corners', 'pill');
  await setBoth(O, L, 'brand', 'accent', 'red');
  ({oracle, local} = await both(O, L, ['show', 'brand', '--json']));
  assert.equal(local.status, 0, local.stderr);
  assert.deepEqual(differing(oracle.json.data, local.json.data), {});
  assert.equal(local.json.data.colorFiles.config, oracle.json.data.colorFiles.config);

  // A build that no longer matches its settings is built again, and said.
  for (const dir of [O, L]) fs.rmSync(path.join(dir, 'themes/brand/brand.css'));
  ({oracle, local} = await both(O, L, ['show', 'brand', '--json']));
  assert.deepEqual(local.json.data.notes, oracle.json.data.notes);
  assert.ok(fs.existsSync(path.join(L, 'themes/brand/brand.css')));

  // The text: every block the oracle prints up to its pages' list, the
  // sheet's component count aside (each framework counts its own sheet).
  const text = await both(O, L, ['show', 'brand']);
  const blocks = s => s.split(/\n\n(?:skipped|missed|unreached|wiring):/)[0].replace(/^sheetComponents: +\d+\n/m, '');
  assert.equal(blocks(text.local.stdout), blocks(text.oracle.stdout));
});

test('show refuses as the oracle refuses', {skip, timeout: 300_000}, async t => {
  const O = oracleProject(t);
  const L = vueProject(t);
  await both(O, L, ['new', 'brand']);
  const mismatches = [];
  for (const args of [
    ['show', 'nosuch'], ['show', 'Brand'], ['show', 'brand', '--section', 'bogus'], ['show', 'brand', 'extra'],
    ['show', 'brand', '--section', 'actions', '--section', 'inputs'], ['show'], ['show', 'corners'], ['show', 'brand,other'],
  ]) {
    const {oracle, local} = await both(O, L, [...args, '--json']);
    if (oracle.status !== local.status || JSON.stringify(refusal(oracle.json)) !== JSON.stringify(refusal(local.json))) {
      mismatches.push({args: args.join(' '), oracle: refusal(oracle.json), local: refusal(local.json) ?? local.stderr});
    }
  }
  assert.deepEqual(mismatches, []);
  // A damaged settings file: its refusal and its way on.
  for (const dir of [O, L]) fs.writeFileSync(path.join(dir, 'themes/brand/brand.settings.json'), '{broken');
  const {oracle, local} = await both(O, L, ['show', 'brand', '--json']);
  assert.deepEqual(refusal(local.json), refusal(oracle.json));
});
