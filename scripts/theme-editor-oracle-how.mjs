#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file The fixed-oracle matrix for `theme editor how`.
 *
 *   node scripts/theme-editor-oracle-how.mjs            write the artifact
 *   node scripts/theme-editor-oracle-how.mjs --report   compare only
 *
 * Runs every case of the matrix through the pinned @astryxdesign/cli 0.7.17
 * (api/theme-edit/_how.mjs themeEditHow in a throwaway project linked to
 * `.reference/node_modules`; the text through its CLI for the text cases)
 * and through the local port with the oracle's own project facts and theme
 * engine injected (its PartData, targets, token defaults, stylesheet reads,
 * base theme, and the verdict of every step the local port asks `set`'s
 * check for), and records what the oracle answers in
 * scripts/theme-editor-preview/oracle-how.generated.json: each case's
 * answer digest (JSON and text), every recorded verdict, and the cases the
 * local port does not answer yet (the committed gap ledger). The replay
 * test (theme-editor-how-oracle.test.mjs) rebuilds the injected host from
 * the artifact alone, so it never needs the reference packages.
 *
 * @position theme editor how fidelity — the oracle the local port is held to
 */
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {syntroficWords} from './theme-editor-how-settings.mjs';
import {ThemeEditorError} from './theme-editor-how-commands.mjs';
import {makeHowCompiler} from './theme-editor-how-compiler.mjs';
import {COMPONENT_DOCS, CSS_PROPERTY_LIST} from './theme-editor-how-tables.mjs';

const repo = fileURLToPath(new URL('..', import.meta.url));
export const ARTIFACT = path.join(repo, 'scripts/theme-editor-preview/oracle-how.generated.json');
const CENSUS = path.join(repo, 'scripts/theme-editor-preview/oracle-census.generated.json');

// ---------------------------------------------------------------------------
// Normalization: the oracle's answer as the Syntrofic CLI words it.

/** The oracle's run prefix in its throwaway project. */
const ORACLE_STEM = /npx @astryxdesign\/cli@0\.7\.17 experimental theme/g;

/** @param {string} text */
export const oracleWords = text => syntroficWords(String(text).replace(ORACLE_STEM, 'astryx experimental theme'));

/** @param {any} v @returns {any} */
const walkStrings = (v, f) =>
  typeof v === 'string'
    ? f(v)
    : Array.isArray(v)
      ? v.map(x => walkStrings(x, f))
      : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walkStrings(x, f)]))
        : v;

/** An outcome as compared: the answer, or the refusal's message, code and suggestions. */
export function outcomeOf(result, error) {
  if (error) {
    if (!error || typeof error.message !== 'string' || !error.code) throw error;
    return {
      error: {
        message: error.message,
        code: error.code,
        suggestions: (error.suggestions ?? []).map(({name, reason}) => ({name, reason})),
      },
    };
  }
  return {data: result.data};
}

export const digest = value => createHash('sha1').update(typeof value === 'string' ? value : JSON.stringify(value)).digest('hex').slice(0, 16);

// ---------------------------------------------------------------------------
// The step key every recorded verdict is filed under.

/** @param {Array<Record<string, unknown>>} steps */
export const stepsKey = steps =>
  JSON.stringify(steps.map(st => [st.verb, st.thing, st.value ?? null, st.on ?? null, st.when ?? null, st.state ?? null, st.mode ?? null, st.only ? 1 : 0]));

// ---------------------------------------------------------------------------
// Picture fixtures: the same bytes in the oracle project and the replay.

function crc32(buf) {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
function chunk(type, body) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(body.length);
  const tb = Buffer.from(type, 'latin1');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([tb, body])));
  return Buffer.concat([len, tb, body, crc]);
}
/** A PNG from raw scanline bytes (filter byte included per row). */
function png({width, height, depth = 8, colorType, rows, extra = [], idat}) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = depth;
  ihdr[9] = colorType;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    ...extra.map(([t, b]) => chunk(t, b)),
    chunk('IDAT', idat ?? zlib.deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
/** Rows of a picture whose every pixel is f(x, y) → bytes, each row with a filter byte. */
function rowsOf(width, height, f, filter = 0) {
  const out = [];
  for (let y = 0; y < height; y++) {
    out.push(filter);
    for (let x = 0; x < width; x++) out.push(...f(x, y));
  }
  return Buffer.from(out);
}

/** The picture fixtures: file name → bytes. */
export function pictureFixtures() {
  const stripes = (x, y) => (y < 4 ? [255, 255, 255] : y < 12 ? [37, 99, 235] : x < 8 ? [17, 24, 39] : [229, 231, 235]);
  return {
    'rgb.png': png({width: 16, height: 16, colorType: 2, rows: rowsOf(16, 16, stripes)}),
    'rgba.png': png({width: 8, height: 8, colorType: 6, rows: rowsOf(8, 8, (x, y) => [x * 30, y * 30, 120, x < 2 ? 0 : x < 4 ? 128 : 255])}),
    'gray.png': png({width: 6, height: 4, colorType: 0, rows: rowsOf(6, 4, x => [x * 50])}),
    'gray-alpha.png': png({width: 4, height: 4, colorType: 4, rows: rowsOf(4, 4, (x, y) => [x * 80, y * 85])}),
    'palette.png': png({
      width: 4, height: 2, colorType: 3,
      rows: rowsOf(4, 2, (x, y) => [(x + y) % 3]),
      extra: [['PLTE', Buffer.from([255, 0, 0, 0, 255, 0, 0, 0, 255])], ['tRNS', Buffer.from([255, 128])]],
    }),
    'deep.png': png({width: 2, height: 2, depth: 16, colorType: 2, rows: rowsOf(2, 2, x => [x ? 255 : 0, 0, 128, 0, 0, 0])}),
    'filtered.png': png({width: 5, height: 3, colorType: 2, rows: rowsOf(5, 3, (x, y) => [x * 40, y * 60, 20], 1)}),
    'keyed.png': png({width: 3, height: 1, colorType: 2, rows: rowsOf(3, 1, x => [x * 100, 0, 0]), extra: [['tRNS', Buffer.from([0, 0, 0, 0, 0, 0])]]}),
    'clear.png': png({width: 2, height: 2, colorType: 6, rows: rowsOf(2, 2, () => [10, 20, 30, 0])}),
    'one.png': png({width: 1, height: 1, colorType: 2, rows: rowsOf(1, 1, () => [124, 58, 237])}),
    'damaged.png': png({width: 4, height: 4, colorType: 2, rows: Buffer.alloc(0), idat: Buffer.from([1, 2, 3, 4])}),
    'short.png': png({width: 4, height: 4, colorType: 2, rows: rowsOf(4, 2, () => [1, 2, 3])}),
    'interlaced.png': (() => {
      const b = png({width: 2, height: 2, colorType: 2, rows: rowsOf(2, 2, () => [1, 2, 3])});
      // IHDR's interlace byte, with its CRC rewritten.
      const ihdr = Buffer.from(b.subarray(12, 12 + 4 + 13));
      ihdr[4 + 12] = 1;
      const out = Buffer.from(b);
      ihdr.copy(out, 12);
      out.writeUInt32BE(crc32(ihdr), 12 + 17);
      return out;
    })(),
    'photo.jpg': Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1]),
    'fake.png': Buffer.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 1, 0, 1, 0]),
    'notes.txt': Buffer.from('not a picture\n'),
    'Screenshot 2026-01-01 at 1.23.45 PM.png': png({width: 2, height: 1, colorType: 2, rows: rowsOf(2, 1, x => [x * 200, 100, 50])}),
  };
}

/** Write the picture fixtures into a folder. @param {string} dir */
export function writePictureFixtures(dir) {
  for (const [name, bytes] of Object.entries(pictureFixtures())) fs.writeFileSync(path.join(dir, name), bytes);
}

// ---------------------------------------------------------------------------
// The matrix.

/** A case: the subject, the options the CLI passes, and an id. */
const caseOf = (scenario, subject, options = {}) => ({scenario, subject, options});

/** How the CLI passes words typed unquoted (each word its own argument). */
const words = (scenario, line, extra = {}) =>
  caseOf(scenario, line, {words: line.split(/\s+/).filter(Boolean), ...extra});
/** How the CLI passes one quoted argument. */
const quoted = (scenario, line, extra = {}) => caseOf(scenario, line, {words: [line], ...extra});
const listed = (scenario, kind, filter = '', extra = {}) => caseOf(scenario, filter, {list: kind, ...extra});

/**
 * Every case: each part, component, token, CSS property, dial, group and
 * aspect by name (and in other cases, plurals and typos), every list and
 * its filters, typed tokens, tool questions, pictures, refusals, and the
 * plain-words questions the help names.
 * @param {{targets: Array<{key: string, component: string}>, tokens: string[], properties: string[], dials: string[], families: string[], aspects: string[], components: string[]}} names
 */
export function howMatrix(names) {
  const S = 'none';
  const out = [];
  const push = (...xs) => out.push(...xs);
  const typo = w => (w.length > 4 ? w.slice(0, 2) + w[3] + w[2] + w.slice(4) : `${w}x`);
  // Parts: by name, upper case, plural, a typo, and as a question about them.
  const keys = [...new Set(names.targets.map(t => t.key))];
  for (const k of keys) push(words(S, k));
  for (const k of keys.filter((_, i) => i % 3 === 0)) push(words(S, k.toUpperCase()), words(S, `${k}s`), words(S, `${k}?`));
  for (const k of keys.filter((_, i) => i % 5 === 1)) push(words(S, typo(k)), quoted(S, `explain the ${k}`), quoted(S, `tell me about ${k}`));
  // Components by their own name (PascalCase), and lower case.
  for (const c of names.components) push(words(S, c));
  for (const c of names.components.filter((_, i) => i % 4 === 0)) push(words(S, c.toLowerCase()));
  // Tokens: with and without dashes, upper case, var(), a label.
  for (const t of names.tokens) push(words(S, t), words(S, t.slice(2)));
  for (const t of names.tokens.filter((_, i) => i % 6 === 0)) push(words(S, `var(${t})`), words(S, t.toUpperCase()), quoted(S, `what does ${t} do`));
  // CSS properties, and a few as JavaScript spells them.
  for (const p of names.properties) push(words(S, p));
  for (const p of names.properties.filter((_, i) => i % 9 === 0)) {
    const camel = p.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    if (camel !== p) push(words(S, camel));
    push(words(S, `${p}:`));
  }
  // Dials, groups, aspects: by name, plural or singular, typos, explained.
  for (const d of names.dials) push(words(S, d), words(S, `${d}s`), words(S, typo(d)), quoted(S, `explain ${d}`), quoted(S, `what does ${d} more do`), quoted(S, `what is the ${d} dial`));
  for (const f of names.families) push(words(S, f), words(S, f.replace(/s$/, '')), words(S, f.toUpperCase()), quoted(S, `describe the ${f}`));
  for (const a of [...names.aspects, 'colors', 'palette', 'colour', 'colours']) push(words(S, a), words(S, `${a}s`), words(S, `${a}.`));
  // Lists: every kind in its forms, unknown kinds, filters.
  const kinds = ['dials', 'dial', 'tokens', 'token', 'parts', 'part', 'groups', 'group', 'properties', 'property', 'kinds', 'kind', '', 'Tokens', 'PARTS', 'colors', 'dails', 'tokns', 'partz', 'xyz'];
  for (const k of kinds) push(listed(S, k));
  const filters = ['accent', 'radius', 'button', 'input', 'card', 'nav', 'border', 'text', 'color', 'menu', 'zzz', 'chec', 'shadow', 'font', 'spacing', 'size', 'dialog', 'tab', 'calendar', 'icons', 'avatar', 'form', 'chart', 'table', 'picker', 'toast', 'gap', 'background'];
  for (const k of ['dials', 'tokens', 'parts', 'groups', 'properties']) for (const f of filters) push(listed(S, k, f));
  for (const w of ['dials', 'tokens', 'parts', 'groups', 'properties', 'dial', 'token', 'part', 'group', 'property']) push(words(S, w));
  push(listed(S, 'tokens', '', {at: ['1,1']}));
  // Typed tokens.
  for (const line of [
    '--color-accent #ff0000', '--color-accent: #e11d48', '--color-accent: #e11d48;', '--radius-element 8px', '--radius-element: 8px',
    '--spacing-4 to 12px', 'set --color-accent red', 'change --color-accent to blue', 'token --border-width 2px', 'make --radius-container 4px',
    '--color-acent red', '--colr-accent red', '--color-accent red in dark mode', '--color-accent red in light mode', '--font-family-body "Georgia, serif"',
    "--font-family-body 'Inter'", '--focus-outline-width: 3px', '--color-text-primary #111', '--color-background-body white', '--shadow-med none',
    '--color-accent darker', '--color-accent and --color-border bigger', '--nonsense-token 4px', '--on button', '--color-accent', '--color-accent do',
    '--size-element-md 40px', '--text-body-size 15px', '--duration-fast 100ms', '--ease-standard ease-out', '--color-accent #zzz', '--radius-element red',
  ]) push(quoted(S, line), words(S, line));
  // Questions about the tool.
  for (const q of [
    'help', 'usage', '?', 'how does this work', 'what can i ask', 'what can you do', 'list all tokens', 'show me all the parts', 'list the dials',
    'show every group', 'list properties', 'how do i see my changes', 'preview the theme', 'check my edits', 'how do i use this theme in my app',
    'add my theme to the app', 'rename the theme', 'what changed', 'what did i change', 'what does my theme set', 'make a second theme', 'another theme',
    'media queries', 'on mobile', 'print styles', 'how round are buttons', 'what is the current accent', 'what are the available dials',
    'which font does the body use', 'what values', 'what options are there', 'corners right now', 'is my theme valid', 'check my theme',
    'how many dials', 'how many tokens are there', 'list every change', 'show all settings', 'which parts are rounded', 'why is the card white',
    'which cli version', 'what cli', 'astryx version', 'where are the files stored', 'where is the theme saved', 'edit the css by hand',
    'hand-edit the module', 'difference between corners and border-radius', 'difference between --radius-element and corners',
    'difference between the spacing and padding', 'how big are the inputs', 'what font does the theme use', 'which token does the card read',
    'what values does corners take', 'what does --color-accent do', 'what is --radius-element for', "what's the variable for card padding",
    'is there a token for the page background', 'what are the tokens for text', 'explain spacing', 'tell me about the accent', 'describe my corners',
    'explain buttons', 'what does spacing less do', 'what does the font dial do', 'what is the mode dial', 'what does accent do in dark mode',
  ]) push(quoted(S, q));
  // Plain-words questions the help names (the question reader's).
  for (const q of [
    'rounder buttons', 'white text in the banner', 'bold white text in the header', 'remove shadows from cards', 'cards: 8px radius; buttons: 4px',
    'make the accent purple', 'darker borders', 'no borders on inputs', 'more padding in cards', 'pill buttons', 'square corners everywhere',
    'tooltips grey like the rest', 'cards match the theme', 'secondary buttons white', 'make links underlined', 'bigger text', 'lighter text',
    'everything except buttons rounder', "buttons shouldn't have shadows", 'turn off the focus ring', 'a gradient on the header', 'red danger buttons',
    'tighter spacing', 'a serif font for headings', 'monospace code', 'dark mode background #111', 'hover color for buttons #2563eb',
  ]) push(quoted(S, q), words(S, q));
  // Refusals and odd inputs.
  push(caseOf(S, '', {words: []}), caseOf(S, '   ', {words: ['   ']}), caseOf(S, '', {}));
  push(words(S, 'card', {at: ['1,1']}), words(S, 'card', {count: 3}), words(S, 'card', {theme: ''}), words(S, 'card', {theme: 'nope'}));
  push(listed(S, 'parts', 'card', {theme: ''}), words(S, 'constructor'), words(S, '__proto__'), words(S, 'toString'), words(S, 'hasOwnProperty'));
  push(words(S, 'x'), words(S, 'ab'), words(S, 'zzzz'), words(S, 'gizmo'), quoted(S, 'a'.repeat(80)), quoted(S, 'tab\there'), quoted(S, 'bell\u0007'));
  push(words(S, 'corners:'), words(S, 'var(--radius-element)'), words(S, 'paddingLeft'), words(S, 'borderRadius'), words(S, 'fooBar'));
  push(quoted(S, 'card padding ½'), quoted(S, '1½rem padding'), quoted(S, '¼ corners'), quoted(S, '2¾ spacing'));
  // Pictures.
  const pics = Object.keys(pictureFixtures());
  for (const p of pics) push(quoted(S, p));
  for (const p of ['rgb.png', 'rgba.png', 'palette.png']) {
    push(caseOf(S, p, {words: [p, '3']}), caseOf(S, p, {words: [p, '0']}), caseOf(S, p, {words: [p, 'x']}), caseOf(S, p, {words: [p, '2', 'more']}));
    push(caseOf(S, p, {words: [p], at: ['0,0']}), caseOf(S, p, {words: [p], at: ['0,0;1,1', '2,2']}), caseOf(S, p, {words: [p], at: ['0,0 1,1 3,3']}));
    push(caseOf(S, p, {words: [p], at: ['99,99']}), caseOf(S, p, {words: [p], at: ['-1,0;99,1;0,99;50,50']}), caseOf(S, p, {words: [p], at: ['1.5,2']}));
    push(caseOf(S, p, {words: [p], at: ['1,2,3']}), caseOf(S, p, {words: [p], at: ['']}), caseOf(S, p, {words: [p], at: ['0,0'], count: 2}));
    push(caseOf(S, p, {words: [p], count: 2}), caseOf(S, p, {words: [p], count: 0}), caseOf(S, p, {words: [p], count: 1.5}));
  }
  push(caseOf(S, 'rgb.png', {words: ['rgb.png'], at: [Array.from({length: 1001}, () => '0,0').join(';')]}));
  push(quoted(S, 'missing.png'), caseOf(S, 'missing.png', {words: ['missing.png', '3']}), caseOf(S, 'missing.png', {words: ['missing.png', 'x']}), quoted(S, 'pic.jpeg'), quoted(S, 'shot.webp'));
  push(caseOf(S, 'rgb.png', {list: 'parts', at: ['1,1']}));
  // An app with one changed theme: the answers are for it, and --theme
  // and a first word may name it.
  const B = 'brand';
  for (const k of keys.filter((_, i) => i % 4 === 0)) push(words(B, k));
  for (const t of names.tokens.filter((_, i) => i % 5 === 0)) push(words(B, t));
  for (const p of names.properties.filter((_, i) => i % 12 === 0)) push(words(B, p));
  for (const d of names.dials) push(words(B, d), quoted(B, `what does ${d} more do`));
  for (const f of names.families) push(words(B, f));
  for (const a of [...names.aspects, 'colors', 'palette']) push(words(B, a));
  for (const k of ['dials', 'tokens', 'parts', 'groups', 'properties', '']) push(listed(B, k), listed(B, k, 'accent'), listed(B, k, 'card', {theme: 'brand'}));
  for (const q of ['help', 'how do i see my changes', 'how do i use this theme in my app', 'rename the theme', 'what changed', 'make a second theme',
    'how round are buttons', 'is my theme valid', 'list every change', 'where are the files stored', 'edit the css by hand', 'what does --color-accent do',
    'difference between corners and border-radius', 'media queries', 'which parts are rounded', 'cards match the theme', 'rounder buttons']) push(quoted(B, q));
  for (const line of ['--color-accent #ff0000', '--radius-element: 8px', '--spacing-4 18px', '--spacing-4 20px', '--color-accent red in dark mode', 'set --color-accent #7c3aed']) push(quoted(B, line));
  for (const theme of ['brand', 'Brand', 'brnad', 'nope', '', 'themes/brand', 'my-theme'])
    for (const sub of ['card', 'corners', 'colors', '--color-accent']) push(words(B, sub, {theme}));
  for (const line of ['brand corners', 'brand card', 'brand make buttons pill', 'brand --color-accent red', 'brand', 'brand colors']) push(words(B, line), quoted(B, line));
  push(words(S, 'card', {theme: 'brand'}), words(S, 'my-theme corners'));
  // Ids: the scenario and a digest of the arguments, in order.
  const seen = new Set();
  return out
    .map(c => ({...c, id: `${c.scenario}:${digest([c.subject, c.options])}`}))
    .filter(c => !seen.has(c.id) && seen.add(c.id));
}

// ---------------------------------------------------------------------------
// The injected host: the oracle's facts and engine, live or recorded.

/**
 * A how host over a recorded oracle scenario: the project facts, the theme
 * store (its editor themes, as the fixed reader loaded them), and the theme
 * engine (each theme's base, settable states, and every recorded step
 * verdict). `live` answers what the recording does not have yet (the
 * generator's oracle); without it such a question is reported in
 * `missing`, never guessed.
 * @param {any} facts the artifact's project facts
 * @param {any} scenario the artifact's scenario record
 * @param {{cwd: string, parts?: any, live?: any, missing?: Set<string>}} options
 */
export function recordedHost(facts, scenario, {cwd, parts, live, missing = new Set()}) {
  const targets = facts.targets;
  const project = {
    cwd,
    targets,
    target: new Map(targets.map(t => [t.key, t])),
    components: COMPONENT_DOCS,
    core: {tokenDefaults: facts.tokenDefaults, tokenTypes: facts.tokenTypes},
    stylesheetReads: token => facts.stylesheetTokens.includes(token),
    stylesheetText: facts.stylesheetText ?? '',
    baseInstalled: b => facts.installedBases.includes(b),
    installLine: packages => facts.installLines[packages.join(' ')] ?? `npm install ${packages.join(' ')}`,
  };
  // The census file lists parts by name; the fixed PartData keeps its own
  // order, which the readers of a token are listed in.
  const partData = parts ?? (() => {
    const census = JSON.parse(fs.readFileSync(CENSUS, 'utf8'));
    const order = facts.partOrder ?? Object.keys(census.map);
    return {...census, map: Object.fromEntries(order.map(k => [k, census.map[k]]))};
  })();
  const C = makeHowCompiler(project, partData);
  const recordOf = (table, key, ask, fallback) => {
    if (Object.hasOwn(table, key)) return table[key];
    if (live) return (table[key] = ask());
    missing.add(key);
    return fallback;
  };
  const engine = {
    async theme(slug) {
      const env = recordOf(scenario.envs, slug, () => live.env(slug), null);
      if (!env) throw new Error(`no recorded engine for theme ${slug}`);
      const checks = (scenario.checks[slug] ??= {});
      const settable = (scenario.settable[slug] ??= {});
      return {
        base: env.base,
        own: env.own ?? {light: env.base.light, dark: env.base.dark},
        bodyFontReachesHeadings: env.bodyFontReachesHeadings,
        check: steps => recordOf(checks, stepsKey(steps), () => live.check(slug, steps), {ok: true}),
        settableStates: part => recordOf(settable, part, () => live.settable(slug, part), []),
        ...({
              measure: (steps, intent) => recordOf(
                ((scenario.measures ??= {})[slug] ??= {}),
                JSON.stringify([steps, intent]),
                () => live.measure(slug, steps, intent),
                null,
              ),
              valueAfter: (steps, part, prop) => recordOf(
                ((scenario.values ??= {})[slug] ??= {}),
                JSON.stringify([steps, part, prop]),
                () => live.valueAfter(slug, steps, part, prop),
                null,
              ),
            }),
      };
    },
  };
  engine.settableStates = (slug, part) => recordOf(((scenario.settable ??= {})[slug] ??= {}), part, () => live.settable(slug, part), []);
  const loaded = name => {
    const r = recordOf(scenario.themes, name, () => live.loadTheme(name), {error: {message: `There is no theme ${name}.`, code: 'ERR_UNKNOWN_THEME', suggestions: []}});
    if (r.error) throw new ThemeEditorError(r.error.message, r.error.suggestions.map(x => ({...x})), r.error.code);
    return r;
  };
  const store = {
    editedThemes: (order = 'name') => [...(order === 'changed' ? scenario.changed : scenario.edited)],
    loadTheme: name => JSON.parse(JSON.stringify(loaded(name).data)),
    themeSourceParseError: name => loaded(name).parseError ?? null,
    themeSourceProblem: async name => loaded(name).problem ?? null,
    appDefault: () => scenario.appDefault ?? null,
    undoSteps: slug => scenario.themes[slug]?.undo ?? 0,
    previewDamage: () => null,
  };
  const ctx = {project, C, parts: partData, unchecked: null, store, engine};
  return {
    cwd,
    store,
    requireProject() {},
    async context() {
      return ctx;
    },
  };
}

// ---------------------------------------------------------------------------
// The generator.

/** The scenarios: the app with no editor theme, and one with a changed theme. */
const SCENARIOS = {
  none: {themes: []},
  brand: {themes: [['brand', [['corners', 'pill'], ['accent', '#7c3aed'], ['--spacing-4', '18px'], ['background-color', '#fafafa', {on: 'card'}]]]]},
};

async function buildOracle() {
  const {loadOracleModules, makeOracleProject} = await import('./theme-editor-oracle-harness.mjs');
  const m = await loadOracleModules();
  const imp = rel => import(pathToFileURL(path.join(m.api, rel)).href);
  const [how, howCommands, tables, adapter] = await Promise.all([imp('_how.mjs'), imp('_how-commands.mjs'), imp('_tables.mjs'), imp('_adapter.mjs')]);
  const census = JSON.parse(fs.readFileSync(CENSUS, 'utf8'));
  const sortedMap = map => JSON.stringify(Object.keys(map).sort().map(k => [k, map[k]]));
  const scenarios = {};
  let facts = null;
  let names = null;
  for (const [name, spec] of Object.entries(SCENARIOS)) {
    const cwd = makeOracleProject({bases: ['neutral']});
    writePictureFixtures(cwd);
    for (const [slug, sets] of spec.themes) {
      await adapter.themeEditNew(slug, {cwd, like: 'neutral'});
      for (const [thing, value, flags = {}] of sets) await adapter.themeEditSet(slug, thing, value, {cwd, ...flags});
    }
    const ctx = await m.context.context(cwd);
    if (sortedMap(census.map) !== sortedMap(ctx.parts.map) || JSON.stringify(census.pairs) !== JSON.stringify(ctx.parts.pairs))
      throw new Error('The fixed PartData differs from scripts/theme-editor-preview/oracle-census.generated.json; regenerate it first.');
    if (!facts) {
      const tokens = Object.keys(ctx.project.core.tokenDefaults);
      const css = fs.readFileSync(ctx.project.req.resolve('@astryxdesign/core/astryx.css'), 'utf8');
      const missingBases = tables.LIKE.filter(b => !m.project.baseInstalled(ctx.project, b));
      const installLines = {};
      if (missingBases.length) {
        const pk = missingBases.map(b => `@astryxdesign/theme-${b}`);
        installLines[pk.join(' ')] = oracleWords(m.project.installLine(ctx.project.cwd, pk));
      }
      facts = {
        partOrder: Object.keys(ctx.parts.map),
        targets: ctx.project.targets.map(t => ({key: t.key, className: t.className, component: t.component, props: t.props, states: t.states, stateValues: t.stateValues})),
        tokenDefaults: Object.fromEntries(tokens.map(k => [k, String(ctx.project.core.tokenDefaults[k])])),
        tokenTypes: Object.fromEntries(tokens.map(k => [k, ctx.C.typeOf(k)])),
        stylesheetTokens: tokens.filter(k => new RegExp(`var\\(${k}[,)]`).test(css)),
        stylesheetText: css,
        installedBases: tables.LIKE.filter(b => m.project.baseInstalled(ctx.project, b)),
        installLines,
      };
      names = {
        targets: facts.targets,
        tokens,
        properties: [...CSS_PROPERTY_LIST],
        dials: Object.keys(tables.DIALS),
        families: Object.keys(tables.FAMILIES),
        aspects: [...m.check.ASPECTS],
        components: Object.keys(ctx.project.components).sort(),
      };
    }
    const envs = new Map();
    const envOf = async slug => {
      if (!envs.has(slug)) {
        const named = m.settings.editedThemes(cwd).includes(slug) ? slug : undefined;
        envs.set(slug, await howCommands.howTheme(ctx, cwd, named));
      }
      return envs.get(slug);
    };
    // Every theme the scenario's answers can be for, built before any case.
    const slugs = spec.themes.length ? spec.themes.map(([s]) => s) : ['my-theme'];
    for (const s of slugs) await envOf(s);
    const themesRecord = {};
    for (const s of spec.themes.map(([slug]) => slug)) {
      themesRecord[s] = {
        data: m.settings.loadTheme(cwd, s),
        parseError: m.settings.themeSourceParseError(cwd, s),
        problem: (await m.settings.themeSourceProblem(cwd, s)) ?? null,
        undo: envs.get(s).undoSteps,
      };
    }
    const record = {
      edited: m.settings.editedThemes(cwd, 'name'),
      changed: m.settings.editedThemes(cwd, 'changed'),
      appDefault: null,
      themes: themesRecord,
      envs: {},
      settable: {},
      checks: {},
      measures: {},
      values: {},
    };
    const live = {
      env: slug => {
        const env = envs.get(slug);
        const own = JSON.stringify(env.own) === JSON.stringify({light: env.base.light, dark: env.base.dark}) ? undefined : env.own;
        return {
          base: {light: env.base.light, dark: env.base.dark, components: env.base.components ?? {}},
          ...(own ? {own} : {}),
          bodyFontReachesHeadings: env.bodyFontReachesHeadings,
        };
      },
      check: (slug, steps) => walkStrings(envs.get(slug).check(JSON.parse(JSON.stringify(steps))), oracleWords),
      measure: (slug, steps, intent) => envs.get(slug).measure(JSON.parse(JSON.stringify(steps)), JSON.parse(JSON.stringify(intent))),
      valueAfter: (slug, steps, part, prop) => envs.get(slug).valueAfter(JSON.parse(JSON.stringify(steps)), part, prop),
      settable: (slug, part) => {
        const env = envs.get(slug);
        return m.check.settableStates(ctx, env.slug, env.data, part);
      },
      loadTheme: theme => {
        try {
          const data = m.settings.loadTheme(cwd, theme);
          const parseError = m.settings.themeSourceParseError(cwd, theme);
          return {data, parseError, problem: null, undo: envs.get(theme)?.undoSteps ?? 0};
        } catch (e) {
          return walkStrings(outcomeOf(null, e), oracleWords);
        }
      },
    };
    const oracleHow = async c => {
      try {
        return outcomeOf(await how.themeEditHow(c.subject, {cwd, ...c.options}));
      } catch (e) {
        return outcomeOf(null, e);
      }
    };
    scenarios[name] = {cwd, record, live, oracleHow};
  }
  return {m, scenarios, facts, names};
}

/** The text the fixed CLI prints for a case, through its own binary. */
function oracleText(cli, cwd, c) {
  const args = ['experimental', 'theme', 'editor', 'how'];
  if (c.options.list != null) args.push('--list', c.options.list, ...(c.subject ? c.subject.split(' ') : []));
  else args.push(...(c.options.words ?? [c.subject]));
  for (const a of c.options.at ?? []) args.push('--at', a);
  if (c.options.theme != null) args.push('--theme', c.options.theme);
  const r = spawnSync(process.execPath, [path.join(cli, 'clients/cli/bin/astryx.mjs'), ...args], {cwd, encoding: 'utf8', env: {...process.env, NO_COLOR: '1', CI: '1'}});
  return r.status === 0 ? oracleWords(r.stdout.replace(/\n$/, '')) : null;
}

/** Run the local port over one case with a host. */
export async function localHow(c, host) {
  const {themeEditHow} = await import('./theme-editor-how.mjs');
  try {
    return outcomeOf(await themeEditHow(c.subject, {...c.options, cwd: host.cwd, host}));
  } catch (e) {
    return outcomeOf(null, e);
  }
}

/** Which cases also go through the fixed CLI binary for their text: a spread of every kind. */
export const textCase = (c, i) => (c.options.list != null ? i % 7 === 0 : i % 9 === 0);

const argValue = flag => (process.argv.includes(flag) ? process.argv[process.argv.indexOf(flag) + 1] : null);

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const report = ['--report', '--sample', '--only'].some(f => process.argv.includes(f));
  const o = await buildOracle();
  const {howText} = await import('./theme-editor-how-text.mjs');
  const sample = Number(argValue('--sample') ?? 1);
  const only = argValue('--only') ? new RegExp(argValue('--only')) : null;
  const cases = howMatrix(o.names).filter((c, i) => i % sample === 0 && (!only || only.test(JSON.stringify([c.scenario, c.subject, c.options]))));
  const hosts = Object.fromEntries(Object.entries(o.scenarios).map(([name, s]) =>
    [name, recordedHost(o.facts, s.record, {cwd: s.cwd, live: s.live})]));
  const records = [];
  const ledger = {};
  let match = 0;
  let textMatch = 0;
  let textCases = 0;
  const shown = Number(argValue('--show') ?? 0);
  let showedMismatch = 0;
  const started = Date.now();
  for (const [i, c] of cases.entries()) {
    const s = o.scenarios[c.scenario];
    const expected = walkStrings(await s.oracleHow(c), oracleWords);
    const got = await localHow(c, hosts[c.scenario]);
    const same = JSON.stringify(got) === JSON.stringify(expected);
    const rec = {id: c.id, subject: c.subject, options: c.options, kind: expected.data?.kind ?? `error:${expected.error.code}`, d: digest(expected)};
    if (expected.error) rec.error = expected.error;
    if (same) match++;
    else {
      (ledger[got.error?.code === 'ERR_NOT_PORTED' ? 'not-ported' : 'mismatch'] ??= []).push(c.id);
      if (got.error?.code !== 'ERR_NOT_PORTED' && showedMismatch++ < shown) {
        console.log('---', c.id, JSON.stringify(c.subject), JSON.stringify(c.options));
        console.log('oracle', JSON.stringify(expected).slice(0, 1500));
        console.log('local ', JSON.stringify(got).slice(0, 1500));
      }
    }
    if (!expected.error && textCase(c, i)) {
      const text = oracleText(o.m.cli, s.cwd, c);
      if (text != null) {
        textCases++;
        rec.t = digest(text);
        if (got.data && howText({type: 'themeEdit.how', data: got.data}) === text) textMatch++;
        else if (same) {
          (ledger['text-mismatch'] ??= []).push(c.id);
          if (process.argv.includes('--show-text')) {
            const mine = howText({type: 'themeEdit.how', data: got.data}).split('\n');
            const theirs = text.split('\n');
            const at = theirs.findIndex((l, k) => l !== mine[k]);
            console.log('--- text', c.id, JSON.stringify(c.subject), 'line', at);
            console.log('oracle:', JSON.stringify(theirs.slice(Math.max(0, at - 1), at + 3)));
            console.log('local :', JSON.stringify(mine.slice(Math.max(0, at - 1), at + 3)));
          }
        }
      }
    }
    records.push(rec);
    if (i % 250 === 0) console.error(`${i}/${cases.length} (${Math.round((Date.now() - started) / 1000)}s)`);
  }
  for (const ids of Object.values(ledger)) ids.sort();
  const summary = {
    cases: cases.length,
    match,
    mismatch: (ledger.mismatch ?? []).length,
    notPorted: (ledger['not-ported'] ?? []).length,
    textCases,
    textMatch,
    textMismatch: (ledger['text-mismatch'] ?? []).length,
    checks: Object.values(o.scenarios).reduce((n, s) => n + Object.values(s.record.checks).reduce((k, t) => k + Object.keys(t).length, 0), 0),
  };
  console.log(JSON.stringify(summary));
  if (!report) {
    const artifact = {
      version: '0.7.17',
      provenance: 'Fixed @astryxdesign/cli 0.7.17 api/theme-edit/_how.mjs themeEditHow (and its CLI text for the text cases) over @astryxdesign/core 0.7.17 (.reference), by scripts/theme-editor-oracle-how.mjs; outputs normalized by syntroficWords',
      summary,
      facts: o.facts,
      scenarios: Object.fromEntries(Object.entries(o.scenarios).map(([name, s]) => [name, s.record])),
      ledger,
      cases: records,
    };
    fs.writeFileSync(ARTIFACT, `${JSON.stringify(artifact)}\n`);
    console.log(`wrote ${path.relative(repo, ARTIFACT)} (${fs.statSync(ARTIFACT).size} bytes)`);
  }
  for (const s of Object.values(o.scenarios)) fs.rmSync(s.cwd, {recursive: true, force: true});
  process.exit(0);
}
