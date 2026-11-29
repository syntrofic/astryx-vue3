import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {renderVueThemeCensus, loadThemeTargetMetadata} from '../theme-editor-census-render.mjs';

const repo = fileURLToPath(new URL('../..', import.meta.url));
const syncScript = path.join(repo, 'scripts/sync-theme-editor.mjs');

test('catalog census renders through the Vue SSR machinery, caches deterministically, and indexes real pairs', async () => {
  const first = await renderVueThemeCensus();
  const second = await renderVueThemeCensus();
  assert.equal(second.provenance.cache, 'hit');
  assert.deepEqual(second.census, first.census, 'a cache hit reproduces the census byte-for-byte');

  const {census, provenance} = first;
  // The census input is the fixed upstream catalog: bare component trees at
  // cap-24 variant coverage plus the sample page, exactly what the fixed
  // extraction reads. Overlay surfaces join through the client-drawn layer
  // pass rather than showcase-only open variants.
  assert.ok(provenance.jobs > 600, `the census renders the full upstream catalog, got ${provenance.jobs}`);
  assert.ok(provenance.documents >= provenance.jobs, 'every catalog row renders a census document');
  assert.ok(provenance.pairs >= 150, `a real census measures the fixed catalog's text pairs, got ${provenance.pairs}`);
  assert.ok(provenance.layerDocuments > 0, 'client-drawn open layers join the census');
  for (const part of ['tooltip', 'popover', 'selector-search', 'command-palette-item', 'dialog-header-end-content', 'dialog-header-close-icon', 'drawer-header-end-content', 'drawer-header-close-icon']) {
    assert.ok(census.map[part], `${part} is extracted from client-drawn open layers`);
  }
  // CommandPalette forwards its default slot to Dialog, so the fixed catalog's
  // composed CommandPaletteGroup sample reaches the rendered census.
  for (const part of ['command-palette-group', 'command-palette-group-heading']) {
    assert.ok(census.map[part], `${part} is extracted from the composed command palette sample`);
  }
  assert.equal(provenance.failures.length, 0, `render failures: ${JSON.stringify(provenance.failures.slice(0, 2))}`);

  // The census indexes the component parts the targets table names, with
  // measurement-shaped pair entries.
  assert.ok(census.map.button, 'button is in the census map');
  const pair = census.pairs.find(entry => entry.text === 'button');
  assert.ok(pair, 'at least one measured pair involves button text');
  assert.equal(typeof pair.sample, 'string', 'pairs carry the measured sample text');
  assert.ok(pair.fg?.tokens?.length, 'pairs carry the foreground token chain');
  assert.ok(pair.bg?.tokens?.length, 'pairs carry the background token chain');

  // Extraction target names come from the generated targets snapshot rows.
  const {keys, rows} = await loadThemeTargetMetadata();
  assert.ok(keys.length > 100);
  assert.ok(rows.some(row => row.key === 'button' && row.className === 'astryx-button'));
});

function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'syntrofic-theme-editor-contrast-'));
  t.after(() => fs.rmSync(cwd, {recursive: true, force: true}));
  fs.mkdirSync(path.join(cwd, 'themes/min'), {recursive: true});
  fs.mkdirSync(path.join(cwd, 'src'), {recursive: true});
  fs.mkdirSync(path.join(cwd, 'node_modules/@syntrofic'), {recursive: true});
  fs.symlinkSync(path.join(repo, 'packages/core'), path.join(cwd, 'node_modules/@syntrofic/core'), 'dir');
  fs.symlinkSync(fs.realpathSync(path.join(repo, 'node_modules/vue')), path.join(cwd, 'node_modules/vue'), 'dir');
  return cwd;
}

function writeSettings(cwd, rows) {
  fs.writeFileSync(path.join(cwd, 'themes/min/min.settings.json'), `${JSON.stringify({
    like: 'none',
    mode: 'both',
    settings: rows,
  }, null, 2)}\n`);
}

function sync(cwd) {
  return spawnSync(process.execPath, [syncScript, 'min', '--compile', '--from-settings', '--json'], {cwd, encoding: 'utf8', timeout: 240_000});
}

test('post-compile contrast analysis surfaces measured text and track problems with scoped fix lines', t => {
  const cwd = fixture(t);
  writeSettings(cwd, [
    {source: 'token', thing: '--color-accent', value: '#eeeeee'},
  ]);
  const result = sync(cwd);
  assert.equal(result.status, 0, result.stderr?.slice(0, 400));
  const out = JSON.parse(result.stdout);
  assert.equal(out.warnings?.some(note => note.includes('contrast analysis could not run')) ?? false, false,
    `analysis must not degrade: ${JSON.stringify(out.warnings)}`);

  // A white-on-pale-accent regression: measured through the real rendered
  // catalog, reported per mode with a part-and-state-scoped repair command.
  const text = out.colorProblems?.find(({problem}) => problem.includes('text in button') && problem.includes('--color-on-accent'));
  assert(text, `expected a measured button text problem, got: ${JSON.stringify(out.colorProblems?.slice(0, 4))}`);
  assert.match(text.problem, /is 1\.\d+:1 in light/);
  assert.match(text.fix, /^syntrofic theme editor set min --color-on-accent '#[0-9a-f]{6}' --on button --when variant:primary --mode light$/);

  // Non-text contrast: a pale accent on slider-thumb/progress-bar-fill tracks.
  const track = out.colorProblems?.find(({problem}) => problem.includes('slider-thumb'));
  assert(track, 'expected a measured track contrast problem for slider-thumb');
  assert.match(track.fix, /--on slider-thumb --mode light$/);

  // Every contrast row is the sync-propagated shape: problem string + fix command.
  for (const row of out.colorProblems ?? []) {
    assert.equal(typeof row.problem, 'string');
    assert.equal(typeof row.fix, 'string');
  }
});

test('a contrast-clean theme compiles with zero measured color problems, deterministically', t => {
  const rows = [
    {source: 'token', thing: '--color-accent', value: '#005fcc'},
    {source: 'token', thing: '--spacing-4', value: 'calc(var(--spacing-2) * 2)'},
  ];
  const compile = () => {
    const cwd = fixture(t);
    writeSettings(cwd, rows);
    const result = sync(cwd);
    assert.equal(result.status, 0, result.stderr?.slice(0, 400));
    return JSON.parse(result.stdout);
  };
  const first = compile();
  const second = compile();
  assert.deepEqual(first.colorProblems ?? [], [],
    `a baseline compile reports no measured contrast problems: ${JSON.stringify(first.colorProblems?.slice(0, 3))}`);
  assert.deepEqual(second.colorProblems, first.colorProblems, 'contrast output is deterministic across compiles');
  assert.deepEqual(second.changes, first.changes, 'the whole compile output stays deterministic');
});

test('the compile result carries contrast provenance and sync output stays shaped for hosts', async t => {
  const cwd = fixture(t);
  writeSettings(cwd, [{source: 'token', thing: '--color-accent', value: '#eeeeee'}]);
  const {compileThemeEditorSource} = await import('../theme-editor-compile.mjs');
  const source = path.join(cwd, 'themes/min');
  const settings = JSON.parse(fs.readFileSync(path.join(source, 'min.settings.json'), 'utf8'));
  const result = await compileThemeEditorSource({
    cwd, folder: source, slug: 'min', binding: 'minTheme', file: path.join(source, 'min.theme.ts'),
    settings, paletteInput: {}, needsSource: true,
    fail: message => new Error(message),
  });
  assert.ok(result.contrast, 'the compile result records contrast provenance');
  assert.ok(result.contrast.pairs >= 150, `census pair count is recorded, got ${result.contrast.pairs}`);
  assert.equal(typeof result.contrast.problems, 'number');
  assert.ok(result.contrast.key?.length >= 32, 'provenance carries the census cache key');
  assert.ok(result.contrast.durationMs != null, 'provenance carries the analysis cost');

  // The sync JSON keeps its documented shape: colorProblems is a list of
  // {problem, fix} rows whether empty or not.
  const synced = sync(cwd);
  assert.equal(synced.status, 0, synced.stderr?.slice(0, 400));
  const out = JSON.parse(synced.stdout);
  assert(Array.isArray(out.colorProblems));
  assert(Array.isArray(out.changes));
});
