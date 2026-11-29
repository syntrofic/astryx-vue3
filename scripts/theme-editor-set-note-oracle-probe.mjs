#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Probe the pinned Astryx 0.7.17 oracle's `setting.note` surface for
 *   `set` (the census-attribution feeds note and its sibling branches), with
 *   per-case reset: token-on-part accepted cases, the scoped variants
 *   (--when/--state/--mode/--only), the family-fallback and mixed-reader
 *   notes, unscoped token sets (read, unread, dial-written and SOFT tokens),
 *   non-token sets, undo and the unchanged-change ordering. Records each
 *   case's probe arguments, the oracle's status, its whole `setting` object
 *   (key order is the oracle's own), its `notes` array and its error in
 *   scripts/theme-editor-preview/set-note-oracle-probe.generated.json.
 *
 *   The same run extracts the fixed token tables the note computation reads
 *   as data — the core token defaults (which token another's default is
 *   built from), the tokens Core's own stylesheet reads outside the parts,
 *   the palette-token set dialWrites tests, and each base theme's file and
 *   per-part token reads — into
 *   scripts/theme-editor-preview/token-note-tables.generated.json, the
 *   production input scripts/theme-editor-property-checks.mjs consumes.
 * @input the pinned @astryxdesign/cli 0.7.17 in .reference, run in a
 *   throwaway React app.
 * @output scripts/theme-editor-preview/set-note-oracle-probe.generated.json
 *   and scripts/theme-editor-preview/token-note-tables.generated.json
 * @position scripts/ — the oracle pin
 *   scripts/theme-editor-preview/theme-editor-set-note.test.mjs replays; run
 *   once per oracle upgrade, never in the test loop.
 */
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const repo = fileURLToPath(new URL('..', import.meta.url));
const reference = path.join(repo, '.reference/node_modules');
// The reference install is the probe's fixed oracle: guard it. A circular
// symlink here (seen once after a probe run, cause unknown — nothing in the
// probe or the oracle CLI writes one) makes every run fail in ways that
// read as oracle behavior, so the real package is verified before anything
// runs, and the run refuses to start rather than pinning corrupted bytes.
for (const name of ['cli', 'core']) {
  const link = path.join(reference, '@astryxdesign', name);
  const target = fs.readlinkSync(link);
  if (path.resolve(path.dirname(link), target) === link) {
    throw new Error(`${link} is a circular symlink; restore it to the .pnpm package before probing`);
  }
}
const cliDir = fs.realpathSync(path.join(reference, '@astryxdesign/cli'));
const BASES = ['neutral', 'butter', 'chocolate', 'gothic', 'matcha', 'stone', 'y2k'];
const OUT = path.join(repo, 'scripts/theme-editor-preview/set-note-oracle-probe.generated.json');
const TABLES_OUT = path.join(repo, 'scripts/theme-editor-preview/token-note-tables.generated.json');

function oracleProject() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'astryx-setnote-'));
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
 * fresh theme), and a label. Cases the oracle refuses pin the refusal, so
 * the replay holds the gate itself. `theme` names a base when the case
 * builds on one.
 */
export const SET_NOTE_PROBE_CASES = [
  // --- token-on-part accepted: the feeds note ----------------------------
  {label: 'border-width on card', args: ['set', 'brand', '--border-width', '2px', '--on', 'card']},
  {label: 'radius-container on card', args: ['set', 'brand', '--radius-container', '8px', '--on', 'card']},
  {label: 'spacing-4 on card', args: ['set', 'brand', '--spacing-4', '20px', '--on', 'card']},
  {label: 'color-text-primary on card', args: ['set', 'brand', '--color-text-primary', '#111111', '--on', 'card']},
  {label: 'color-accent on button', args: ['set', 'brand', '--color-accent', '#123456', '--on', 'button']},
  {label: 'radius-element on button', args: ['set', 'brand', '--radius-element', '6px', '--on', 'button']},
  {label: 'color-background-card on card', args: ['set', 'brand', '--color-background-card', '#fafafa', '--on', 'card']},
  {label: 'border-width on checkbox-indicator', args: ['set', 'brand', '--border-width', '2px', '--on', 'checkbox-indicator']},
  {label: 'spacing-2 on text-input', args: ['set', 'brand', '--spacing-2', '10px', '--on', 'text-input']},
  {label: 'radius-element on badge', args: ['set', 'brand', '--radius-element', '4px', '--on', 'badge']},
  {label: 'color-text-secondary on dialog', args: ['set', 'brand', '--color-text-secondary', '#334455', '--on', 'dialog']},
  // --- scoped variants: the note does not change with the scope ----------
  {label: 'border-width on card state hover', args: ['set', 'brand', '--border-width', '3px', '--on', 'card', '--state', 'hover']},
  {label: 'color-text-primary on card mode dark', args: ['set', 'brand', '--color-text-primary', '#222222', '--on', 'card', '--mode', 'dark']},
  {label: 'color-text-primary on card state+mode', args: ['set', 'brand', '--color-text-primary', '#223344', '--on', 'card', '--state', 'hover', '--mode', 'dark']},
  {label: 'border-width on checkbox-indicator only', args: ['set', 'brand', '--border-width', '2px', '--on', 'checkbox-indicator', '--only']},
  {label: 'color-accent on card when variant:default', args: ['set', 'brand', '--color-accent', '#123456', '--on', 'card', '--when', 'variant:default']},
  {label: 'border-width on card when variant:muted', args: ['set', 'brand', '--border-width', '2px', '--on', 'card', '--when', 'variant:muted']},
  {label: 'spacing-2 on inputs group', args: ['set', 'brand', '--spacing-2', '10px', '--on', 'inputs']},
  {label: 'color-text-primary on inputs group', args: ['set', 'brand', '--color-text-primary', '#101010', '--on', 'inputs']},
  {label: 'color-text-secondary on inputs group', args: ['set', 'brand', '--color-text-secondary', '#454545', '--on', 'inputs']},
  {label: 'spacing-2 on checks group', args: ['set', 'brand', '--spacing-2', '12px', '--on', 'checks']},
  // --- the conditional-read family fallback ------------------------------
  {label: 'color-accent on card: the containers fallback', args: ['set', 'brand', '--color-accent', '#123456', '--on', 'card']},
  // --- the status twin: a status token a part reads by another name ------
  {label: 'color-error-muted on banner', args: ['set', 'brand', '--color-error-muted', '#123456', '--on', 'banner']},
  {label: 'color-error on banner', args: ['set', 'brand', '--color-error', '#123456', '--on', 'banner']},
  // --- a part with no compiled record outside a family -------------------
  {label: 'border-width on avatar-status-dot', args: ['set', 'brand', '--border-width', '2px', '--on', 'avatar-status-dot']},
  // --- unscoped token sets -------------------------------------------------
  {label: 'color-accent whole theme: read, no note', args: ['set', 'brand', '--color-accent', '#654321']},
  {label: 'border-width whole theme: read, no note', args: ['set', 'brand', '--border-width', '2px']},
  {label: 'spacing-8 whole theme: read, no note', args: ['set', 'brand', '--spacing-8', '30px']},
  {label: 'radius-full whole theme: read, no note', args: ['set', 'brand', '--radius-full', '0px']},
  {label: 'color-text-info whole theme: built-from note', args: ['set', 'brand', '--color-text-info', '#123456']},
  {label: 'font-size-base whole theme: built-from note', args: ['set', 'brand', '--font-size-base', '14px']},
  {label: 'spacing-9 whole theme: dial-written note', args: ['set', 'brand', '--spacing-9', '40px']},
  {label: 'font-size-4xs whole theme: dial-written note', args: ['set', 'brand', '--font-size-4xs', '9px']},
  {label: 'color-shadow whole theme: core-styles or fallback note', args: ['set', 'brand', '--color-shadow', '#123456']},
  {label: 'color-border-info whole theme: unread note chain', args: ['set', 'brand', '--color-border-info', '#123456']},
  {label: 'duration-slow whole theme: SOFT, no note', args: ['set', 'brand', '--duration-slow', '200ms']},
  // --- non-token sets ------------------------------------------------------
  {label: 'corners pill dial', args: ['set', 'brand', 'corners', 'pill']},
  {label: 'accent dial', args: ['set', 'brand', 'accent', '#112233']},
  {label: 'corners 0.5rem: the resave note', args: ['set', 'brand', 'corners', '0.5rem']},
  {label: 'padding on card property', args: ['set', 'brand', 'padding', '9px', '--on', 'card']},
  {label: 'background-color on card property', args: ['set', 'brand', 'background-color', '#eeeeee', '--on', 'card']},
  {label: 'color on side-nav property: the reach note', args: ['set', 'brand', 'color', '#123456', '--on', 'side-nav']},
  // --- ordering: the note on a change that changed nothing ----------------
  {label: 'unchanged token-on-part keeps the note', setup: [['set', 'brand', '--border-width', '2px', '--on', 'card']], args: ['set', 'brand', '--border-width', '2px', '--on', 'card']},
  // --- undo carries no note -------------------------------------------------
  {label: 'undo of a token-on-part setting', setup: [['set', 'brand', '--border-width', '2px', '--on', 'card']], args: ['undo', 'brand', '--border-width', '--on', 'card']},
  // --- base themes: the base's own reads count ----------------------------
  {label: 'color-accent on card on neutral', theme: 'neutral', args: ['set', 'brand', '--color-accent', '#123456', '--on', 'card']},
  {label: 'border-width on card on neutral', theme: 'neutral', args: ['set', 'brand', '--border-width', '2px', '--on', 'card']},
  {label: 'color-border-info whole theme on neutral', theme: 'neutral', args: ['set', 'brand', '--color-border-info', '#123456']},
  // --- the already-shows note: the accumulated build already shows it ------
  {label: 'already: border-width 1px repeats core default', args: ['set', 'brand', '--border-width', '1px']},
  {label: 'already: spacing-4 1rem repeats core default', args: ['set', 'brand', '--spacing-4', '1rem']},
  {label: 'already: corners small repeats core default', args: ['set', 'brand', 'corners', 'small']},
  {label: 'already: corners medium differs, no note', args: ['set', 'brand', 'corners', 'medium']},
  {label: 'already: accent mode dark under every-mode same value', setup: [['set', 'brand', '--color-accent', '#123456']], args: ['set', 'brand', '--color-accent', '#123456', '--mode', 'dark']},
  {label: 'already: accent mode light under every-mode same value', setup: [['set', 'brand', '--color-accent', '#123456']], args: ['set', 'brand', '--color-accent', '#123456', '--mode', 'light']},
  {label: 'already: border-width on card over whole-theme, write shape moves', setup: [['set', 'brand', '--border-width', '2px']], args: ['set', 'brand', '--border-width', '2px', '--on', 'card']},
  {label: 'already: radius-element 8px repeats core default', args: ['set', 'brand', '--radius-element', '8px']},
  {label: 'already: accent light half of the default pair', args: ['set', 'brand', '--color-accent', '#0064E0', '--mode', 'light']},
  {label: 'already: border-width 1px on neutral', theme: 'neutral', args: ['set', 'brand', '--border-width', '1px']},
  {label: 'already: corners small on neutral differs, no note', theme: 'neutral', args: ['set', 'brand', 'corners', 'small']},
  {label: 'already: spacing medium repeats core default', args: ['set', 'brand', 'spacing', 'medium']},
  {label: 'already: font-size-base 0.875rem, with the phones note', args: ['set', 'brand', '--font-size-base', '0.875rem']},
  // --- the covered-paints notes ---------------------------------------------
  {label: 'covered: background-color on card', args: ['set', 'brand', 'background-color', '#eeeeee', '--on', 'card']},
  {label: 'covered: background-color on button', args: ['set', 'brand', 'background-color', '#eeeeee', '--on', 'button']},
  {label: 'covered: background shorthand on button', args: ['set', 'brand', 'background', '#eeeeee', '--on', 'button']},
  {label: 'covered: background-color on badge', args: ['set', 'brand', 'background-color', '#eeeeee', '--on', 'badge']},
  {label: 'covered: background-color on text-input spreads', args: ['set', 'brand', 'background-color', '#eeeeee', '--on', 'text-input']},
  {label: 'covered: background-color on card mode dark', args: ['set', 'brand', 'background-color', '#eeeeee', '--on', 'card', '--mode', 'dark']},
  {label: 'covered: background-color on switch, rest and state flags', args: ['set', 'brand', 'background-color', '#eeeeee', '--on', 'switch']},
  {label: 'covered: token accent over a fill on button', setup: [['set', 'brand', 'background-color', '#eeeeee', '--on', 'button']], args: ['set', 'brand', '--color-accent', '#123456']},
  {label: 'covered: dial accent over a fill on button', setup: [['set', 'brand', 'background-color', '#eeeeee', '--on', 'button']], args: ['set', 'brand', 'accent', '#123456']},
  {label: 'covered: background-color on card state hover, no note', args: ['set', 'brand', 'background-color', '#eeeeee', '--on', 'card', '--state', 'hover']},
  {label: 'covered: background-color on the inputs group', args: ['set', 'brand', 'background-color', '#eeeeee', '--on', 'inputs']},
  {label: 'covered: background-color on card when variant, no note', args: ['set', 'brand', 'background-color', '#eeeeee', '--on', 'card', '--when', 'variant:default']},
];

/** Run the matrix against the oracle and return the pin records. */
export async function probeSetNoteOracle() {
  const dir = oracleProject();
  const records = [];
  try {
    for (const c of SET_NOTE_PROBE_CASES) {
      fs.rmSync(path.join(dir, 'themes'), {recursive: true, force: true});
      const made = await run(dir, ['new', 'brand', ...(c.theme ? ['--like', c.theme] : [])]);
      if (made.status !== 0) {
        // `--like` is not the flag every version knows: try the base as a
        // positional reading before giving the case up as a probe failure.
        const again = await run(dir, ['new', 'brand']);
        if (again.status !== 0) throw new Error(`new failed for ${c.label}: ${made.stderr.slice(0, 200)}`);
        if (c.theme) {
          const based = await run(dir, ['set', 'brand', 'base', c.theme]);
          if (based.status !== 0) throw new Error(`base ${c.theme} failed for ${c.label}: ${based.stderr.slice(0, 200)}`);
        }
      }
      for (const s of c.setup ?? []) {
        const r = await run(dir, s);
        if (r.status !== 0) throw new Error(`setup failed for ${c.label}: ${s.join(' ')}: ${r.stderr.slice(0, 200)}`);
      }
      const r = await run(dir, [...c.args, '--json']);
      let out = null;
      try {
        out = JSON.parse(r.stdout);
      } catch {
        out = null;
      }
      records.push({
        label: c.label,
        args: c.args,
        setup: c.setup ?? [],
        ...(c.theme ? {theme: c.theme} : {}),
        status: r.status,
        setting: out?.data?.setting ?? null,
        notes: out?.data?.notes ?? null,
        error: out?.error ?? null,
      });
    }
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
  return records;
}

/**
 * The fixed token tables the note computation reads as data, extracted from
 * the pinned oracle packages: the core token defaults, the tokens Core's
 * stylesheet reads anywhere (the whole-theme note's core-styles arm), the
 * palette tokens dialWrites tests, and each base theme's file-wide and
 * per-part token reads (the base arms).
 */
export async function extractTokenNoteTables() {
  const {loadOracleModules, makeOracleProject} = await import('./theme-editor-oracle-harness.mjs');
  const modules = await loadOracleModules();
  const dir = makeOracleProject({bases: BASES});
  try {
    const ctx = await modules.context.context(dir);
    const tokenDefaults = {...(ctx.project.core.tokenDefaults ?? {})};
    // The tokens Core's stylesheet reads, by the fixed coreStylesRead regex
    // per token: `var\(\s*<token>\s*[,)]` over the built astryx.css.
    let css = '';
    try {
      css = fs.readFileSync(ctx.project.req.resolve('@astryxdesign/core/astryx.css'), 'utf8');
    } catch {
      css = '';
    }
    const coreCssReads = {};
    for (const token of Object.keys(tokenDefaults)) {
      coreCssReads[token] = new RegExp(`var\\(\\s*${token.replace(/[-]/g, '\\-')}\\s*[,)]`).test(css);
    }
    // The palette tokens dialWrites tests, as the fixed _palette.mjs lists them.
    const palette = await import(path.join(cliDir, 'api/theme-edit/_palette.mjs'));
    const paletteTokens = [...palette.PALETTE_TOKENS].sort();
    // Each base theme: the tokens its built module file reads anywhere
    // (baseReads, `var\(<token>[,)]` over the file text) and the tokens each
    // part's own component block reads (baseComponentReads — the fixed
    // reader stringifies the part's object and scans var() references; the
    // imported object carries the same strings).
    const bases = {};
    for (const like of BASES) {
      const file = modules.project.baseModule(dir, like);
      if (!file) continue;
      const text = fs.readFileSync(file, 'utf8');
      const fileTokens = {};
      for (const token of Object.keys(tokenDefaults)) {
        fileTokens[token] = new RegExp(`var\\(${token}[,)]`).test(text);
      }
      let theme = null;
      try {
        const m = await import(pathToFileUrl(file));
        theme = m[`${like}Theme`] ?? Object.values(m).find(v => v && typeof v === 'object' && typeof v.name === 'string');
      } catch {
        theme = null;
      }
      const partTokens = {};
      for (const [part, block] of Object.entries(theme?.components ?? {})) {
        const tokens = new Set();
        for (const match of JSON.stringify(block).matchAll(/var\(\s*(--[a-z0-9-]+)/gi)) tokens.add(match[1]);
        if (tokens.size) partTokens[part] = [...tokens].sort();
      }
      bases[like] = {fileTokens, partTokens};
    }
    return {tokenDefaults, coreCssReads, paletteTokens, bases};
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
}

function pathToFileUrl(file) {
  return `file://${path.resolve(file)}`;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const tables = await extractTokenNoteTables();
  const tablesPin = {
    meta: {
      schema: 'token-note-tables-v1',
      oracle: '@astryxdesign/cli 0.7.17',
      provenance: 'The fixed token tables the set-result note computation reads as data, extracted from the pinned oracle packages by scripts/theme-editor-set-note-oracle-probe.mjs: the core token defaults (the built-from scan), the tokens Core\'s own stylesheet reads anywhere (coreStylesRead), the palette-token set (dialWrites), and each base theme\'s file-wide (baseReads) and per-part (baseComponentReads) token reads. Production consumes this file; regenerate once per oracle upgrade.',
    },
    ...tables,
  };
  fs.writeFileSync(TABLES_OUT, `${JSON.stringify(tablesPin, null, 1)}\n`);
  console.log(`pinned token tables to ${path.relative(repo, TABLES_OUT)}`);
  const records = await probeSetNoteOracle();
  const pin = {
    meta: {
      schema: 'set-note-oracle-probe-v1',
      oracle: '@astryxdesign/cli 0.7.17',
      provenance: 'The pinned oracle\'s setting/note surface per probe case, regenerated by scripts/theme-editor-set-note-oracle-probe.mjs. setting is the oracle\'s whole setting object in its own key order; notes its notes array. The replay (scripts/theme-editor-preview/theme-editor-set-note.test.mjs) reads both byte for byte through the oracleToSyntrofic substitutions.',
      cases: records.length,
    },
    records,
  };
  fs.writeFileSync(OUT, `${JSON.stringify(pin, null, 1)}\n`);
  console.log(`pinned ${records.length} cases to ${path.relative(repo, OUT)}`);
}
