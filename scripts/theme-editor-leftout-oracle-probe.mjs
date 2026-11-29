#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Probe the pinned Astryx 0.7.17 oracle's `leftOut` notes for
 *   `set` cases, with per-case reset: the whole-theme corners and
 *   --border-width notes, the scoping gates, and the gates that shrink or
 *   suppress a list (a whole-theme --radius-full setting, a border line or
 *   a thickness already there). Records each case's probe arguments, the
 *   settings rows the theme holds when the probe runs (as the oracle saves
 *   them) and the oracle's leftOut in
 *   scripts/theme-editor-preview/leftout-oracle-probe.generated.json.
 * @input the pinned @astryxdesign/cli 0.7.17 in .reference, run in a
 *   throwaway React app.
 * @output scripts/theme-editor-preview/leftout-oracle-probe.generated.json
 * @position scripts/ — the oracle pin scripts/theme-editor-leftout.test.mjs
 *   replays; run once per oracle upgrade, never in the test loop.
 */
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const repo = fileURLToPath(new URL('..', import.meta.url));
const reference = path.join(repo, '.reference/node_modules');
const cliDir = fs.realpathSync(path.join(reference, '@astryxdesign/cli'));
const BASES = ['neutral', 'butter', 'chocolate', 'gothic', 'matcha', 'stone', 'y2k'];
const OUT = path.join(repo, 'scripts/theme-editor-preview/leftout-oracle-probe.generated.json');

function oracleProject() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'astryx-leftout-'));
  fs.mkdirSync(path.join(dir, 'node_modules/@astryxdesign'), {recursive: true});
  for (const name of ['core', ...BASES.map(b => `theme-${b}`)]) {
    fs.symlinkSync(fs.realpathSync(path.join(reference, '@astryxdesign', name)), path.join(dir, 'node_modules/@astryxdesign', name), 'dir');
  }
  for (const name of ['react', 'react-dom', '@stylexjs']) fs.symlinkSync(path.join(reference, name), path.join(dir, 'node_modules', name), 'dir');
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({name: 'x', private: true, type: 'module', dependencies: {'@astryxdesign/core': '0.7.17', react: '19.3.1', 'react-dom': '19.3.1'}}));
  fs.mkdirSync(path.join(dir, 'src'));
  return dir;
}

function run(cwd, args) {
  return new Promise(resolve => {
    const child = spawn(process.execPath, [path.join(cliDir, 'clients/cli/bin/astryx.mjs'), 'experimental', 'theme', 'editor', ...args], {cwd, stdio: ['ignore', 'pipe', 'pipe']});
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', c => {
      stdout += c;
    });
    child.stderr.on('data', c => {
      stderr += c;
    });
    child.on('close', status => resolve({status, stdout, stderr}));
  });
}

/**
 * The probe matrix. Each case: the probe command (`args`), the setup
 * commands whose saved settings the probe runs over (`setup`, empty for a
 * fresh theme), and whether the probe runs twice (the unchanged-change
 * note). Cases whose probe the oracle refuses pin the refusal instead of
 * a leftOut, so the replay holds the gate itself.
 */
export const LEFTOUT_PROBE_CASES = [
  {label: 'corners square: the pill note', args: ['set', 'brand', 'corners', 'square']},
  {label: 'corners 0px: the pill note', args: ['set', 'brand', 'corners', '0px']},
  {label: 'corners pill: no note', args: ['set', 'brand', 'corners', 'pill']},
  {label: 'corners small: no note', args: ['set', 'brand', 'corners', 'small']},
  {label: 'corners 2px: no note', args: ['set', 'brand', 'corners', '2px']},
  {label: 'corners 0 bare number: the pill note', args: ['set', 'brand', 'corners', '0']},
  {label: '--border-width 2px: frames, dividers, selected boxes, indicator lines', args: ['set', 'brand', '--border-width', '2px']},
  {label: '--border-width 0px: no frames nor selected boxes', args: ['set', 'brand', '--border-width', '0px']},
  {label: '--border-width 0rem: zero in any unit', args: ['set', 'brand', '--border-width', '0rem']},
  {label: '--border-width 1px: no dividers nor lines at Core’s own width', args: ['set', 'brand', '--border-width', '1px']},
  {label: 'corners square scoped --on: no note', args: ['set', 'brand', 'corners', 'square', '--on', 'card']},
  {label: '--border-width scoped --state --on: no note', args: ['set', 'brand', '--border-width', '3px', '--state', 'hover', '--on', 'card']},
  {label: '--radius-full itself: no note', args: ['set', 'brand', '--radius-full', '0px']},
  {label: 'a whole-theme --radius-full suppresses the pill note', setup: [['set', 'brand', '--radius-full', '0px']], args: ['set', 'brand', 'corners', 'square']},
  {label: 'a scoped --radius-full does not suppress', setup: [['set', 'brand', '--radius-full', '0px', '--on', 'badge']], args: ['set', 'brand', 'corners', 'square']},
  {label: 'a border on a surface covers it: the frames shrink', setup: [['set', 'brand', 'border', '1px solid red', '--on', 'dialog']], args: ['set', 'brand', '--border-width', '2px']},
  {label: 'a divider pinned at its own width: the dividers shrink', setup: [['set', 'brand', '--border-width', '1px', '--on', 'divider']], args: ['set', 'brand', '--border-width', '2px']},
  {label: 'a border on the selected state covers the box: the selected shrink', setup: [['set', 'brand', 'border', '1px solid red', '--on', 'side-nav-item', '--state', 'selected']], args: ['set', 'brand', '--border-width', '2px']},
  {label: 'an indicator line’s thickness set: the lines shrink', setup: [['set', 'brand', 'width', '2px', '--on', 'outline-indicator']], args: ['set', 'brand', '--border-width', '3px']},
  {label: 'the note stands when nothing changed', setup: [['set', 'brand', 'corners', 'square']], args: ['set', 'brand', 'corners', 'square']},
  {label: 'undo never leaves a note', setup: [['set', 'brand', 'corners', 'square']], args: ['undo', 'brand', 'corners']},
];

/** Run the matrix against the oracle and return the pin records. */
export async function probeLeftOutOracle() {
  const dir = oracleProject();
  const records = [];
  try {
    for (const c of LEFTOUT_PROBE_CASES) {
      fs.rmSync(path.join(dir, 'themes'), {recursive: true, force: true});
      await run(dir, ['new', 'brand']);
      for (const s of c.setup ?? []) {
        const r = await run(dir, s);
        if (r.status !== 0) throw new Error(`setup failed for ${c.label}: ${s.join(' ')}: ${r.stderr.slice(0, 200)}`);
      }
      // The settings rows the probe runs over, as the oracle saves them.
      let settingsBefore = null;
      try {
        settingsBefore = JSON.parse(fs.readFileSync(path.join(dir, 'themes/brand/brand.settings.json'), 'utf8')).settings;
      } catch {
        settingsBefore = null;
      }
      const r = await run(dir, [...c.args, '--json']);
      let out = null;
      try {
        out = JSON.parse(r.stdout);
      } catch {
        out = null;
      }
      // The settings rows once the probe ran, as the oracle saves them:
      // the probe row as normalized (a corners size in plain form) is in
      // them, which is the `s` the oracle's leftOutParts read.
      let settingsAfter = null;
      try {
        settingsAfter = JSON.parse(fs.readFileSync(path.join(dir, 'themes/brand/brand.settings.json'), 'utf8')).settings;
      } catch {
        settingsAfter = null;
      }
      records.push({
        label: c.label,
        args: c.args,
        setup: c.setup ?? [],
        settingsBefore,
        settingsAfter,
        status: r.status,
        leftOut: out?.data?.leftOut ?? null,
        error: out?.error ?? null,
      });
    }
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
  return records;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const records = await probeLeftOutOracle();
  const pin = {
    meta: {
      schema: 'leftout-oracle-probe-v1',
      oracle: '@astryxdesign/cli 0.7.17',
      provenance: 'The pinned oracle’s leftOut notes per probe case, regenerated by scripts/theme-editor-leftout-oracle-probe.mjs. settingsBefore is the oracle’s own saved settings rows the probe ran over; the replay (scripts/theme-editor-leftout.test.mjs) appends the probe row as the set pipeline normalizes it.',
      cases: records.length,
    },
    records,
  };
  fs.writeFileSync(OUT, `${JSON.stringify(pin, null, 1)}\n`);
  console.log(`pinned ${records.length} cases to ${path.relative(repo, OUT)}`);
}
