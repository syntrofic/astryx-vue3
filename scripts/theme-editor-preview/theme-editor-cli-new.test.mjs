// `syntrofic theme editor new` against the pinned Astryx 0.7.17
// `astryx experimental theme editor new`, run side by side in a React app
// and a Vue app; the oracle's output is read through the documented
// substitutions (oracleToSyntrofic) and nothing else.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {both, oracleAvailable, oracleProject, read, refusal, runLocal, vueProject} from './theme-editor-cli-harness.mjs';
import {themeSource} from '../theme-editor-edit.mjs';

const skip = !oracleAvailable && 'the pinned @astryxdesign/cli 0.7.17 is not installed in .reference';

// Each refusal, by its envelope: the message, the code and every line.
const REFUSALS = [
  ['new', 'Brand'], ['new', '1abc'], ['new', 'a--b'], ['new', 'b-'], ['new', 'neutral'], ['new', 'con'],
  ['new', 'my theme'], ['new', 'themes/brand'], ['new', 'NeutralTheme'], ['new', '--theme=t2'],
  ['new', 't1', '--like', 'bogus'], ['new', 't1', '--like', 'neutrl'], ['new', 'x', '--like', 'brand'], ['new', 'stone', '--like', 'none'],
  ['new', 't2', '--corners', 'bogus'], ['new', 't2', '--mode', 'light'], ['new', 't2', '--mode', 'bogus'],
  ['new', 't2', '--vibrancy', '70'], ['new', 't2', '--accent', 'nope'], ['new', 'Bogus', '--corners', 'bogus'],
  ['new', 'brand'], ['new', 'brand', '--like', 'none'], ['new', 'brand', '--like', 'stone'],
  ['new', 't9', '--like', 'neutral', '--like', 'stone'], ['new', 't9', '--force'], ['new', 't9', '--corners', 'pill', '--corners', 'small'],
  ['new', 't9', '--png=yes'], ['new', 'my', 'theme'], ['new'], ['new', 'foreign'], ['new', 'filed'],
];

test('every refusal of new is the oracle\'s, envelope for envelope, and writes nothing', {skip, timeout: 300_000}, async t => {
  const O = oracleProject(t);
  const L = vueProject(t);
  const made = await both(O, L, ['new', 'brand']);
  assert.equal(made.oracle.status, 0);
  assert.equal(made.local.status, 0, made.local.stderr);
  for (const dir of [O, L]) {
    fs.mkdirSync(path.join(dir, 'themes/foreign'));
    fs.writeFileSync(path.join(dir, 'themes/foreign/notes.txt'), 'mine\n');
    fs.writeFileSync(path.join(dir, 'themes/filed'), 'a file\n');
  }
  const mismatches = [];
  for (const args of REFUSALS) {
    const {oracle, local} = await both(O, L, [...args, '--json']);
    if (oracle.status !== local.status || JSON.stringify(refusal(oracle.json)) !== JSON.stringify(refusal(local.json))) {
      mismatches.push({args: args.join(' '), oracle: refusal(oracle.json), local: refusal(local.json) ?? local.stderr});
    }
  }
  assert.deepEqual(mismatches, []);
  assert.deepEqual(fs.readdirSync(path.join(L, 'themes')).sort(), ['brand', 'filed', 'foreign']);
  // The text form: `Error: …`, a blank line, then each line with its reason.
  for (const args of [['new', 'Brand'], ['new', 'brand'], ['new', 't1', '--like', 'neutrl']]) {
    const {oracle, local} = await both(O, L, args);
    assert.equal(local.stderr.trimEnd(), oracle.stderr.trimEnd(), args.join(' '));
    assert.equal(local.status, 1);
  }
});

const sameFields = (oracle, local, fields) => Object.fromEntries(fields
  .filter(k => JSON.stringify(oracle[k]) !== JSON.stringify(local[k]))
  .map(k => [k, {oracle: oracle[k], local: local[k]}]));

test('new makes the oracle\'s theme: settings file, result fields, wiring and see lines', {skip, timeout: 600_000}, async t => {
  const O = oracleProject(t);
  const L = vueProject(t);
  const cases = [
    ['new', 'brand'],
    ['new', 't1', '--like', 'Neutral'],
    ['new', 't3', '--mode', 'light-only'],
    ['new', 'd4', '--corners', 'pill', '--accent', 'red'],
    ['new', 't5', '--like', 'stone', '--spacing', 'roomy'],
  ];
  for (const args of cases) {
    const slug = args[1];
    const {oracle, local} = await both(O, L, [...args, '--json']);
    assert.equal(local.status, 0, local.stderr);
    assert.equal(oracle.status, 0);
    assert.equal(local.json.type, 'themeEdit.new');
    const o = oracle.json.data;
    const l = local.json.data;
    // Every field but the app copy's file list (each framework's own
    // build artifacts) and the census-based misses (not ported).
    assert.deepEqual(sameFields(o, l, ['theme', 'like', 'files', 'settings', 'notes', 'problems', 'preview', 'pictures', 'pictureProblem', 'notChecked', 'previewStale', 'see', 'wiring']), {}, args.join(' '));
    assert.ok(l.appCopy.wrote.includes(`src/themes/${slug}/${slug}.js`) && l.appCopy.wrote.includes(`src/themes/${slug}/${slug.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase())}Theme.ts`));
    // The settings file the editor owns is the oracle's byte for byte,
    // its color config hash included.
    assert.equal(read(L, `themes/${slug}/${slug}.settings.json`), read(O, `themes/${slug}/${slug}.settings.json`), `${slug}.settings.json`);
    // The source is written once, in the Vue theme module form, with the
    // oracle's header (the one substitution of the command prefix).
    assert.equal(read(L, `themes/${slug}/${slug}.theme.ts`), themeSource(slug));
    assert.equal(read(L, `themes/${slug}/${slug}.theme.ts`).split('\n').slice(0, 3).join('\n'),
      read(O, `themes/${slug}/${slug}.theme.ts`).split('\n').slice(0, 3).join('\n').replaceAll('astryx experimental theme editor', 'syntrofic theme editor'));
    assert.ok(fs.existsSync(path.join(L, `themes/${slug}/preview.html`)));
    assert.equal(fs.existsSync(path.join(L, `themes/${slug}/.astryx-new.json`)), false, 'the marker comes off last');
    assert.equal(fs.existsSync(path.join(L, `themes/${slug}/${slug}.history.json`)), false, 'new writes no history');
  }
  // The text form of a made theme: the status line, the fields, the tip
  // and the look line, as the oracle prints them.
  const text = await both(O, L, ['new', 'plain']);
  const head = s => s.split('\n\nappCopy:')[0];
  assert.equal(head(text.local.stdout), head(text.oracle.stdout));
  assert.equal(text.local.stdout.split('\n\nwiring:')[1], text.oracle.stdout.split('\n\nwiring:')[1]);
  // --dense prints the status line alone.
  const dense = await runLocal(L, ['new', 'dense', '--dense']);
  assert.equal(dense.stdout, '[ok] made theme "dense"\n');
});

test('new keeps a damaged settings file aside and makes the theme again, as the oracle does', {skip, timeout: 300_000}, async t => {
  const O = oracleProject(t);
  const L = vueProject(t);
  for (const dir of [O, L]) {
    fs.mkdirSync(path.join(dir, 'themes/dm'), {recursive: true});
    fs.writeFileSync(path.join(dir, 'themes/dm/dm.settings.json'), '{not json');
  }
  const {oracle, local} = await both(O, L, ['new', 'dm', '--json']);
  assert.equal(local.status, 0, local.stderr);
  assert.deepEqual(local.json.data.notes, oracle.json.data.notes);
  assert.equal(read(L, 'themes/dm/dm.settings.damaged.json'), '{not json');
  assert.equal(read(L, 'themes/dm/dm.settings.json'), read(O, 'themes/dm/dm.settings.json'));
});
