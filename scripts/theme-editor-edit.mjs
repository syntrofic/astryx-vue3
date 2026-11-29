// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file The editing ground the Syntrofic theme editor's commands share: a
 *   theme's files and name rules, its settings as read, its undo history,
 *   one build of it, its resolved tokens, its preview pages and the lines
 *   that tell how to use it in the app.
 * @input A Vue app's themes/<slug>/ folder and the local compile and sync.
 * @output Vue adaptation of Astryx 0.7.17 api/theme-edit/_settings.mjs
 *   (themeFiles, slugOk, readHistory, commitTheme, loadTheme, describe),
 *   _preview-app.mjs (seeLine, appWiring) and _adapter.mjs (locks).
 * @position scripts/ — imported by theme-editor-new.mjs, -show.mjs,
 *   -undo.mjs and the `set` port.
 */
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ERROR_CODES as E, THEME_EDITOR_PREFIX as P, THEME_EDITOR_HOW, ThemeEditorError, quoteCommandArgument, refuse} from './theme-editor-command.mjs';
import {buildThemeEditorOutputs, refuseIfLockLost, themeLockName, withThemeLocks} from './sync-theme-editor.mjs';
import {readEditorSettingsAsMeant, settingsMarker} from './theme-editor-settings.mjs';
import {themeBinding} from './theme-editor-app-module.mjs';
import {descriptorFromCompiledModule} from './theme-editor-contrast-tokens.mjs';

export {P, THEME_EDITOR_HOW as HOW, E, refuse, quoteCommandArgument, ThemeEditorError};

const repositoryRoot = fileURLToPath(new URL('..', import.meta.url));

/** The built-in themes a theme can build on, neutral first (Astryx 0.7.17 LIKE). */
export const LIKE = ['neutral', 'butter', 'chocolate', 'gothic', 'matcha', 'stone', 'y2k'];

/** What a theme name may be, in words (Astryx 0.7.17 _name-rule.mjs). */
export const NAME_RULE =
  'lowercase letters, digits and dashes, starting with a letter, a dash only between letters or digits (no two in a row, none at the end), 64 characters at most, and not a name Windows reserves (con, prn, aux, nul, com0-com9, lpt0-lpt9, and com¹-com³, lpt¹-lpt³)';

/** The names the theme commands' discovery takes (Astryx 0.7.17 THEME_SLUG_RE). */
export const THEME_SLUG_RE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u;

/** The marker a `new` writes first and removes last (Astryx 0.7.17 NEW_MARKER). */
export const NEW_MARKER = '.astryx-new.json';

/** The undo steps a theme keeps; older ones are dropped. */
export const HISTORY_STEPS = 80;

/** The tokens `show` resolves (Astryx 0.7.17 KEY_TOKENS). */
export const KEY_TOKENS = [
  '--color-accent', '--color-text-accent', '--color-on-accent', '--color-background-body',
  '--color-background-surface', '--color-background-card', '--color-text-primary',
  '--color-text-secondary', '--color-border', '--radius-element', '--radius-container',
  '--spacing-4', '--font-family-body',
];

/** Files a system or a tool puts in any folder; a folder of only these is empty. */
export const FOLDER_JUNK = new Set(['.DS_Store', '.gitkeep', 'Thumbs.db', 'desktop.ini']);

/** A token whose value differs by mode: a color or a shadow (Astryx 0.7.17 MODAL). */
export const isModalToken = token => /^(?:--color-|--syntax-|--shadow-)|^--focus-outline-color$/.test(token);

/** A name Windows does not allow for a file or folder. */
export const windowsReserved = s =>
  /^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(\..*)?$/i.test(s) ||
  // eslint-disable-next-line no-control-regex
  /[<>:"|?*\u0000-\u001f]/.test(s) ||
  /[. ]$/.test(s);

/** A theme name: lowercase letters, digits and dashes, starting with a letter, 64 at most. */
export const slugOk = s => typeof s === 'string' && s.length <= 64 && /^[a-z][a-z0-9-]*$/.test(s) && !windowsReserved(s);

/** The theme name closest to what was typed. */
export const slugFor = name => String(name ?? '')
  .trim()
  .normalize('NFKD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9-]+/g, '-')
  .replace(/^[^a-z]+/, '')
  .replace(/-+$/, '')
  .slice(0, 64)
  .replace(/^.+$/, w => (windowsReserved(w) ? `${w}-theme` : w)) || 'my-theme';

export const kebab = s => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

/** A base named in any form (`Neutral`, `neutralTheme`, `@astryxdesign/theme-neutral`). */
export function baseWord(v) {
  return String(v ?? '')
    .trim()
    .replace(/[\\/]+$/, '')
    .replace(/^.*[\\/]/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/^(@(?:astryxdesign|syntrofic)\/)?theme-|-theme$/g, '');
}

/** Edit distance with two adjacent letters swapped as one edit. */
export function editDistance(a, b) {
  const d = Array.from({length: a.length + 1}, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** The one typo limit: none under four letters, one up to five, else two. */
export const typoLimit = typed => {
  const n = String(typed).trim().replace(/^-+/, '').length;
  return n < 4 ? 0 : n <= 5 ? 1 : 2;
};

export const typoNear = (typed, word) =>
  editDistance(String(typed).trim().toLowerCase(), String(word).trim().toLowerCase()) <= typoLimit(typed);

const negates = x => /(^|[\s-])(not|no|non|without|never|less)([\s-]|$)|anything but|^un(round|bold|rais|outlin|cap)|-none$/i.test(String(x).trim());

/** The names within the typo limit of `x`, nearest first (Astryx 0.7.17 nearest). */
export function nearest(x, list, n = 3) {
  if (negates(x) && ![...list].some(c => /^(no|not)-/.test(c) && typoNear(x, c))) return [];
  if (x.length > 64) return [];
  const limit = typoLimit(x);
  const typed = x.toLowerCase();
  return [...list]
    .filter(c => c.length > 2)
    .map(c => [c, editDistance(typed, c.toLowerCase())])
    .filter(([, d]) => d <= limit)
    .sort((a, b) => a[1] - b[1])
    .slice(0, n)
    .map(([c]) => c);
}

/** The files of one theme, absolute (Astryx 0.7.17 themeFiles). */
export function themeFiles(cwd, slug) {
  const dir = path.join(cwd, 'themes', slug);
  return {
    root: path.join(cwd, 'themes'),
    dir,
    settings: path.join(dir, `${slug}.settings.json`),
    ts: path.join(dir, `${slug}.theme.ts`),
    settingsTs: path.join(dir, `${slug}.settings.ts`),
    js: path.join(dir, `${slug}.js`),
    css: path.join(dir, `${slug}.css`),
    history: path.join(dir, `${slug}.history.json`),
    preview: path.join(dir, 'preview.html'),
    sheet: path.join(dir, 'sheet.html'),
    previewPng: path.join(dir, 'preview.png'),
    sheetPng: path.join(dir, 'sheet.png'),
    appCopy: path.join(cwd, 'src', 'themes', slug),
  };
}

/** A path as a result names it: relative to the project, with forward slashes. */
export const shown = (cwd, file) => path.relative(cwd, file).split(path.sep).join('/');

/** Whether `dir` holds nothing of anyone's. */
export function folderIsEmpty(dir) {
  if (!fs.existsSync(dir)) return true;
  try {
    return fs.lstatSync(dir).isDirectory() && fs.readdirSync(dir).every(n =>
      FOLDER_JUNK.has(n) || (fs.lstatSync(path.join(dir, n)).isDirectory() && folderIsEmpty(path.join(dir, n))));
  } catch {
    return false;
  }
}

/** A theme name near `name` that is valid and whose folder is free. */
export function freeThemeName(cwd, name) {
  for (let n = 2; n < 1000; n += 1) {
    const suffix = `-${n}`;
    const candidate = `${name.slice(0, 64 - suffix.length).replace(/-+$/, '')}${suffix}`;
    if (slugOk(candidate) && !fs.existsSync(themeFiles(cwd, candidate).dir)) return candidate;
  }
  return '<another name>';
}

/** A name `new` takes, for a suggestion. */
export function usableNewName(cwd, name) {
  const base = LIKE.includes(name) ? `my-${name}` : name;
  return slugOk(base) && !fs.existsSync(themeFiles(cwd, base).dir) ? base : freeThemeName(cwd, base);
}

/** A theme name without a pasted label (`theme: t`, `--theme t`), quotes gone. */
export function unlabeledThemeName(s) {
  return String(s ?? '')
    .trim()
    .replace(/^(?:-+(?:theme|name|slug)(?:\s*[:=]\s*|\s+)|(?:theme|name|slug)\s*[:=]\s*)(?=\S)/i, '')
    .replace(/^['"`]+|['"`]+$/g, '')
    .trim();
}

/** The theme a typed path or file name names. */
export function typedThemeName(s) {
  return unlabeledThemeName(s)
    .toLowerCase()
    .replace(/^(\.[\\/])+/, '')
    .replace(/^.*themes[\\/]/, '')
    .replace(/[\\/].*$/, '')
    .replace(/\.(theme\.ts|settings\.(json|ts)|history\.json|css\.d\.ts|d\.ts|css|js|ts)$/, '');
}

/** The theme names a typed name may mean, most likely first. */
export function themeNameReadings(s) {
  const base = unlabeledThemeName(String(s ?? ''))
    .replace(/[\\/]+/g, '/')
    .replace(/^(\.\.?\/)+/, '')
    .replace(/^.*themes\//i, '')
    .replace(/\/+$/, '')
    .replace(/^.*\//, '')
    .replace(/\.(theme\.ts|settings\.(json|ts)|history\.json|css\.d\.ts|d\.ts|doc\.mjs|fonts\.css|css|mjs|js|tsx?)$/i, '')
    .trim();
  const noTheme = base.replace(/([a-z0-9])Theme$/, '$1');
  const read = [base, noTheme === base ? '' : noTheme]
    .flatMap(x => [kebab(x), x.toLowerCase()])
    .filter(x => /[a-z]/i.test(x))
    .map(x => slugFor(x));
  const moduleNames = read.map(n => n.replace(/-?theme$/, '')).filter(n => n && slugOk(n));
  return [...new Set([...read, ...moduleNames])];
}

// The dials and CSS properties a word may name (Astryx 0.7.17 namesSetting).
const DIAL_NAMES = new Set(['corners', 'spacing', 'accent', 'neutral', 'success', 'warning', 'danger', 'info', 'vibrancy', 'font', 'headings', 'surfaces', 'buttons', 'type', 'text-size', 'base', 'mode']);
let knownProperties;
function cssProperties() {
  if (!knownProperties) {
    try {
      knownProperties = new Set(JSON.parse(fs.readFileSync(path.join(repositoryRoot, 'scripts/theme-editor-targets.generated.json'), 'utf8')).cssProperties ?? []);
    } catch {
      knownProperties = new Set();
    }
  }
  return knownProperties;
}
export const isDialName = w => DIAL_NAMES.has(String(w).trim().toLowerCase());

let coreTokenNames;
/** Whether a word is one of Core's design tokens (packages/core/src/styles/tokens.css). */
export function isKnownToken(word) {
  if (!coreTokenNames) {
    try {
      const css = fs.readFileSync(path.join(repositoryRoot, 'packages/core/src/styles/tokens.css'), 'utf8');
      coreTokenNames = new Set([...css.matchAll(/(--[a-z0-9-]+)\s*:/gi)].map(m => m[1].toLowerCase()));
    } catch {
      coreTokenNames = new Set();
    }
  }
  return coreTokenNames.has(String(word).trim().toLowerCase());
}

/** Whether a word names a setting: a dial, a token or a CSS property. */
export function namesSetting(word) {
  const w = String(word).trim().toLowerCase();
  return DIAL_NAMES.has(w) || w.startsWith('--') || cssProperties().has(w);
}

/** Whether a word names a CSS property, which `set` writes only on a part. */
export function needsPart(word) {
  const w = String(word).trim().toLowerCase();
  return !DIAL_NAMES.has(w) && !w.startsWith('--') && cssProperties().has(w);
}

/** Whether text typed where a theme goes names settings. */
export function namesSettingAsTyped(value) {
  const t = String(value ?? '').trim();
  if (!t) return false;
  if (namesSetting(t)) return true;
  if (/^\{/.test(t)) {
    try {
      const keys = Object.keys(JSON.parse(t));
      return keys.length > 0 && keys.every(k => namesSetting(k));
    } catch {
      return false;
    }
  }
  const items = t.split(/\s*[,;|]\s*/).filter(Boolean);
  return items.length > 0 && items.every(item => namesSetting(item.split(/[\s:=]+/)[0]));
}

/** The theme source as the editor first writes it, in the Vue theme module form. */
export function themeSource(slug) {
  const binding = themeBinding(slug);
  const settings = `${binding.slice(0, -'Theme'.length)}Settings`;
  return [
    `// The ${slug} theme. \`${P}\` wrote this file once and never changes it again.`,
    `// The checked settings live in ${slug}.settings.json and the generated ${slug}.settings.ts;`,
    `// change them with \`${P} set ${slug} ...\`. Add your own changes below: they win over the settings.`,
    "import {defineTheme} from '@syntrofic/core/theme';",
    `import {${settings}} from './${slug}.settings';`,
    '',
    `export const ${binding} = defineTheme({`,
    `  extends: ${settings},`,
    `  name: '${slug}',`,
    '});',
    `export {colorModes} from './${slug}.settings';`,
    '',
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Settings and history.

/** A settings file's or undo step's text as JSON, a byte-order mark aside; undefined when it does not parse. */
export function settingsJson(text) {
  if (text == null) return undefined;
  try {
    return JSON.parse(String(text).replace(/^\uFEFF/, ''));
  } catch {
    return undefined;
  }
}

export const settingsShapeOk = data => !!data && typeof data === 'object' && !Array.isArray(data) && Array.isArray(data.settings);

/** Whether every settings entry is an object with a thing name. */
export const entriesReadable = data => settingsShapeOk(data) &&
  data.settings.every(s => s != null && typeof s === 'object' && !Array.isArray(s) && typeof s.thing === 'string');

/** Whether every entry has a thing, a value and a source; else `new` makes the theme again. */
export const settingsEntriesOk = data => entriesReadable(data) &&
  data.settings.every(s => 'value' in s && ['dial', 'token', 'property'].includes(s.source));

/** Whether `new` makes a theme again over this file, keeping it aside. */
export function settingsRemade(data) {
  if (data === undefined) return true;
  return !settingsEntriesOk(readEditorSettingsAsMeant(structuredClone(data)).settings);
}

/** The settings as the file keeps them (Astryx 0.7.17 savedForm). */
export function savedForm(data) {
  return {...data, settings: data.settings.map(s => {
    const entry = {...s};
    delete entry.note;
    return entry;
  })};
}

/** The settings text the editor writes. */
export const settingsText = data => `${JSON.stringify(savedForm(data), null, 2)}\n`;

/**
 * A theme's undo history: the settings text before each change, oldest
 * first, and how many damaged steps were dropped (Astryx 0.7.17
 * readHistory). Every step after the last damaged one is kept.
 */
export function readHistory(file) {
  if (!fs.existsSync(file)) return {steps: [], dropped: 0};
  let st;
  try {
    st = fs.statSync(file);
  } catch {
    st = null;
  }
  if (!st || !st.isFile()) {
    throw new ThemeEditorError(
      `${path.basename(file)} is ${st?.isDirectory() ? 'a folder' : 'not a file'}, so the undo history cannot be read. Give it back its place or its read permission; nothing was changed.`,
      [{name: `ls -la ${quoteCommandArgument(file)}`, reason: 'see what is there'}],
      E.ERR_THEME_INVALID,
    );
  }
  const h = settingsJson(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(h)) return {steps: [], dropped: 1};
  const ok = x => typeof x === 'string' && settingsShapeOk(settingsJson(x));
  let last = -1;
  h.forEach((x, i) => {
    if (!ok(x)) last = i;
  });
  return {steps: h.slice(last + 1), dropped: last + 1};
}

/** A setting's key: its thing and scope (Astryx 0.7.17 keyOf). */
export const keyOf = s => [
  s.thing,
  s.thing === 'headings' ? (s.axis ?? 'weight') : '',
  s.on ?? '', s.when ?? '', s.state ?? '', s.mode ?? '', s.only ? 'only' : '',
].join('|');

/** One line for a setting (Astryx 0.7.17 describe). */
export function describe(s) {
  const where = s.on
    ? ` on ${s.on}${s.only ? ' only' : ''}${s.when ? ` when ${s.when}` : ''}${s.state ? ` :${s.state}` : ''}`
    : s.mode ? ` (whole theme, ${s.mode} mode only)` : ' (whole theme)';
  const value = s.value === undefined ? '(no value)' : s.value;
  return `${s.thing} = ${value}${where}${s.mode && s.on ? ` [${s.mode} only]` : ''}`;
}

/** The scope flags of a setting, as a command line gives them. */
export function scopeFlags(x) {
  return [
    ...(x.on || x.on === '' ? [`--on ${quoteCommandArgument(String(x.on))}`] : []),
    ...(x.when ? [`--when ${quoteCommandArgument(String(x.when))}`] : []),
    ...(x.state ? [`--state ${quoteCommandArgument(String(x.state))}`] : []),
    ...(x.mode ? [`--mode ${quoteCommandArgument(String(x.mode))}`] : []),
    ...(x.only ? ['--only'] : []),
  ];
}

/** The words of an `undo` that removes one setting (Astryx 0.7.17 undoArgs). */
export const undoArgs = x => [
  quoteCommandArgument(String(x.thing)),
  ...(x.thing === 'headings' && x.axis === 'tracking' ? ['tracking'] : []),
  ...scopeFlags(x),
].join(' ');

/** Whether the editor made this folder: its marker, its generated module, its history or its source. */
export function editorMadeFolder(cwd, slug) {
  const f = themeFiles(cwd, slug);
  const firstLine = file => {
    try {
      return fs.readFileSync(file, 'utf8').split('\n', 1)[0];
    } catch {
      return '';
    }
  };
  return fs.existsSync(path.join(f.dir, NEW_MARKER)) ||
    firstLine(f.settingsTs) === `// ${settingsMarker}` ||
    readHistory(f.history).steps.length > 0 ||
    firstLine(f.ts) === `// The ${slug} theme. \`${P}\` wrote this file once and never changes it again.`;
}

/** The themes the editor made here, sorted. */
export function editedThemes(cwd) {
  const root = path.join(cwd, 'themes');
  try {
    return fs.readdirSync(root).filter(d => slugOk(d) && fs.existsSync(themeFiles(cwd, d).settings)).sort();
  } catch {
    return [];
  }
}

/** Refuse when the app's themes/ is a file or a link that leads to no folder. */
export function refuseThemesNotFolder(cwd) {
  const root = path.join(cwd, 'themes');
  const st = fs.lstatSync(root, {throwIfNoEntry: false});
  if (!st) return;
  const isDir = st.isDirectory() || (st.isSymbolicLink() && fs.statSync(root, {throwIfNoEntry: false})?.isDirectory());
  if (isDir) return;
  refuse(E.ERR_FILE_EXISTS,
    `themes in this app is ${st.isSymbolicLink() ? 'a link that does not lead to a folder' : 'a file, not a folder'}, so no editor theme can be read or made: every theme goes in themes/<name>/. Rename or move it, then run the command again.`,
    {run: ['ls -la themes']});
}

/** Refuse a link where the editor reads or writes a theme's own files. */
export function refuseLinks(cwd, slug) {
  const f = themeFiles(cwd, slug);
  for (const p of [f.root, f.dir, f.settings, f.ts, f.settingsTs, f.history, f.js, f.css]) {
    const st = fs.lstatSync(p, {throwIfNoEntry: false});
    if (!st?.isSymbolicLink()) continue;
    let target = '';
    try {
      target = fs.readlinkSync(p);
    } catch {
      target = '';
    }
    const gone = !fs.existsSync(p);
    throw new ThemeEditorError(
      `${path.relative(cwd, p) || p} is a link to ${target || 'another file'}${gone ? ', which does not exist' : ''}; the editor reads and writes a theme's own files only, never through a link. ${gone ? `Put ${target || 'that file'} back, then put` : 'Put'} a copy of it in place of the link. Nothing was changed.`,
      [{name: `ls -l ${quoteCommandArgument(path.relative(cwd, p))}`, reason: 'shows where the link points'}],
      E.ERR_THEME_INVALID,
    );
  }
}

/** The base a settings file names, read as the reader reads it. */
function savedBase(cwd, slug) {
  try {
    const saved = settingsJson(fs.readFileSync(themeFiles(cwd, slug).settings, 'utf8'));
    const like = typeof saved?.like === 'string' ? baseWord(saved.like) : null;
    return like && LIKE.includes(like) ? like : null;
  } catch {
    return null;
  }
}

/** The `new` that makes a theme again, on the base it was built on when that reads. */
function remakeLines(cwd, slug) {
  const base = savedBase(cwd, slug);
  return {base, lines: base ? [`${P} new ${slug} --like ${base}`] : [`${P} new ${slug}`]};
}

/**
 * A theme's settings as every command reads them (Astryx 0.7.17
 * loadTheme), with the reader's notes: a name that is no theme, a theme
 * that is not there, or a settings file that is damaged is refused with
 * the command that works.
 */
export function loadTheme(cwd, slug) {
  refuseThemesNotFolder(cwd);
  const have = editedThemes(cwd);
  if (!slugOk(slug)) {
    const whole = slugFor(String(slug ?? '').trim().toLowerCase());
    const named = slugFor(typedThemeName(slug));
    const camelWords = slugFor(unlabeledThemeName(String(slug ?? '')).replace(/([a-z0-9])([A-Z])/g, '$1-$2'));
    const exists = n => Boolean(n) && fs.existsSync(themeFiles(cwd, n).settings);
    const readings = themeNameReadings(slug);
    const fixed = [named, whole, camelWords, ...readings].find(exists) ?? readings[0] ?? named;
    const same = exists(fixed) ? fixed : null;
    const head = String(slug ?? '').split(/\s*[=:]\s*|\s+/)[0];
    if (!same && head !== String(slug ?? '').trim() && slugOk(head) && exists(head)) {
      refuse(E.ERR_INVALID_ARGUMENT, `"${String(slug ?? '').slice(0, 80)}" is not a theme name (${NAME_RULE}); ${head} is a theme here.`,
        {didYouMean: [head], run: [`${P} show ${head}`]});
    }
    if (!same && namesSettingAsTyped(slug)) {
      refuse(E.ERR_INVALID_ARGUMENT, `"${String(slug ?? '').slice(0, 80)}" names a setting, not a theme; the theme comes first.`,
        {run: have.slice(0, 3).map(h => `${P} show ${h}`)});
    }
    const words = String(slug ?? '').split(/\s*[,;|]\s*/).map(w => slugFor(w.trim())).filter(Boolean);
    if (!same && words.length > 1) {
      const existing = words.filter(w => slugOk(w) && exists(w));
      refuse(E.ERR_INVALID_ARGUMENT, existing.length
        ? `"${String(slug ?? '').slice(0, 80)}" names more than one theme; a command takes one theme at a time.`
        : `"${String(slug ?? '').slice(0, 80)}" names no theme here; the theme comes first.`,
      {run: existing.length ? existing.map(w => `${P} show ${w}`) : have.length ? have.slice(0, 3).map(h => `${P} show ${h}`) : [`${P} new ${words[0]}`]});
    }
    if (!same && !/[a-z0-9]/i.test(String(slug ?? ''))) {
      refuse(E.ERR_INVALID_ARGUMENT,
        `The theme name is empty${String(slug ?? '').trim() ? ` ("${String(slug).slice(0, 20)}" has no letter or digit)` : ''}.${have.length ? ` Themes here: ${have.slice(0, 6).join(', ')}.` : ''}`,
        {run: have.length ? have.slice(0, 3).map(t => `${P} show ${t}`) : [`${P} new my-theme`]});
    }
    refuse(E.ERR_INVALID_ARGUMENT, `"${String(slug ?? '').slice(0, 80)}" is not a theme name (${NAME_RULE}).`,
      same ? {didYouMean: [same], run: [`${P} show ${same}`]}
        : namesSettingAsTyped(slug) ? {run: have.slice(0, 3).map(h => `${P} show ${h}`)} : {run: [`${P} new ${fixed}`]});
  }
  const f = themeFiles(cwd, slug);
  if (!fs.existsSync(f.settings)) {
    const other = [[f.dir, `themes/${slug}`], [f.appCopy, `src/themes/${slug}`]].find(([d]) => fs.existsSync(d));
    const stopped = fs.existsSync(path.join(f.dir, NEW_MARKER)) && !fs.existsSync(f.history);
    if (editorMadeFolder(cwd, slug)) {
      const remake = remakeLines(cwd, slug);
      refuse(E.ERR_UNKNOWN_THEME, `${stopped
        ? `themes/${slug} was left by a \`new\` that was stopped part way, so it has no settings yet. Run new again to finish it; files you added there are kept`
        : `themes/${slug} has lost its settings (${slug}.settings.json is gone), but the editor made it. Run new to make it again: your own files there are kept${fs.existsSync(f.history) ? `, and \`undo ${slug}\` then steps back to the settings from before the last change (the last change itself is not kept)` : ''}`}; ${remake.base ? `it is made again on ${remake.base}, the base it was built on` : 'it starts on no base (the base it was built on cannot be read)'}.`,
      {run: remake.lines});
    }
    const copied = fs.existsSync(f.dir) && fs.lstatSync(f.dir).isDirectory()
      ? fs.readdirSync(f.dir).map(n => /^(.+)\.settings\.json$/.exec(n)?.[1]).find(n => n && n !== slug)
      : undefined;
    if (copied) {
      const files = fs.readdirSync(f.dir).filter(n => n.startsWith(`${copied}.`)).sort();
      const original = fs.existsSync(themeFiles(cwd, copied).settings);
      const camel = s => themeBinding(s).slice(0, -'Theme'.length);
      refuse(E.ERR_UNKNOWN_THEME,
        `themes/${slug} holds the editor files of a theme named ${copied} (${files.slice(0, 4).join(', ')}${files.length > 4 ? ', …' : ''}): it looks like a copy or rename of ${copied}. The editor reads a theme's files by its folder's name, so to edit it as ${slug}, rename each ${copied}.* file there to ${slug}.* (${files.slice(0, 2).map(n => `${n} to ${slug}${n.slice(copied.length)}`).join(', ')}${files.length > 2 ? ', and so on' : ''})${files.includes(`${copied}.theme.ts`) ? `, then in ${slug}.theme.ts change './${copied}.settings' to './${slug}.settings', ${camel(copied)}Settings to ${camel(slug)}Settings (in the import and in extends), name: '${copied}' to name: '${slug}', and ${camel(copied)}Theme to ${camel(slug)}Theme` : ''}${original ? `; ${copied} itself is still in themes/${copied}` : ''}.`,
        {run: original ? [`${P} show ${copied}`, `ls -la themes/${slug}`] : [`ls -la themes/${slug}`]});
    }
    if (other && other[0] === f.dir && !LIKE.includes(slug) && fs.lstatSync(f.dir).isDirectory() && folderIsEmpty(f.dir)) {
      refuse(E.ERR_UNKNOWN_THEME, `themes/${slug} is an empty folder: there is no theme ${slug} yet. new makes it there.`, {run: [`${P} new ${slug}`]});
    }
    if (other || LIKE.includes(slug)) {
      refuse(E.ERR_UNKNOWN_THEME,
        `${other ? `${other[1]} is a theme the editor did not make (written by hand, or ejected)` : `${slug} is a built-in theme`}, so the editor does not change it. Make an editor theme with its own name instead${LIKE.includes(slug) ? `, on top of ${slug}` : ''}.`,
        {run: [
          ...(fs.existsSync(themeFiles(cwd, `my-${slug}`).settings) ? [`${P} show my-${slug}`] : []),
          ...(LIKE.includes(slug) ? [`${P} new ${usableNewName(cwd, `my-${slug}`)} --like ${slug}`] : [`${P} new ${usableNewName(cwd, `my-${slug}`)}`]),
        ]});
    }
    const cleaned = String(slug).replace(/-{2,}/g, '-').replace(/^-+|-+$/g, '');
    const cleanedHere = cleaned !== slug && slugOk(cleaned) && fs.existsSync(themeFiles(cwd, cleaned).settings) ? cleaned : null;
    const near = cleanedHere ? [cleanedHere] : nearest(slug, have);
    const newName = usableNewName(cwd, cleaned || slug);
    refuse(E.ERR_UNKNOWN_THEME, `There is no theme "${slug}" made by this command (no themes/${slug}/${slug}.settings.json).`,
      namesSetting(slug)
        ? {didYouMean: [], run: have.slice(0, 3).map(h => `${P} show ${h}`)}
        : {didYouMean: near, run: near.length ? [`${P} show ${near[0]}`, `${P} new ${newName}`] : [`${P} new ${newName}`]});
  }
  refuseLinks(cwd, slug);
  const steps = readHistory(f.history).steps.length;
  const remake = remakeLines(cwd, slug);
  const remakeText = `make the theme again with ${remake.lines.at(-1)}, which keeps the damaged file beside it and every file of yours${remake.base ? `, on ${remake.base}, the base it was built on` : ', on no base (the base it was built on cannot be read)'}`;
  const remakeRun = remake.lines.map(name => ({name, reason: 'do this instead'}));
  const data = settingsJson(fs.readFileSync(f.settings, 'utf8'));
  const recover = steps
    ? {text: `, or step back to the settings before the last change with ${P} undo ${slug} (the last change is then lost)`, run: [{name: `${P} undo ${slug}`, reason: 'do this instead'}]}
    : settingsRemade(data) ? {text: `; or ${remakeText}`, run: remakeRun} : {text: '', run: []};
  if (data === undefined) {
    throw new ThemeEditorError(`themes/${slug}/${slug}.settings.json is not valid JSON. Fix it by hand${recover.text}.`, recover.run, E.ERR_THEME_INVALID);
  }
  const read = readEditorSettingsAsMeant(structuredClone(data), {bases: editedThemes(cwd).filter(n => n !== slug)});
  if (!settingsShapeOk(read.settings)) {
    throw new ThemeEditorError(
      `themes/${slug}/${slug}.settings.json is damaged: it is not a settings object. Fix it by hand${steps ? `, step back to the settings before the last change with ${P} undo ${slug},` : ''} or ${remakeText}. Nothing was changed.`,
      [...recover.run.filter(r => !/ new /.test(r.name)), ...remakeRun],
      E.ERR_THEME_INVALID,
    );
  }
  const theme = read.settings;
  if (theme.like === 'none') delete theme.like;
  theme.name = slug;
  theme.mode ??= 'both';
  return {data: theme, notes: read.notes ?? [], raw: data};
}

/** The modes a theme has. */
export const modesOf = data => data.mode === 'light-only' ? ['light'] : data.mode === 'dark-only' ? ['dark'] : ['light', 'dark'];

// ---------------------------------------------------------------------------
// Locks, builds and the tokens a build resolves.

/**
 * Run `fn` holding the theme's lock (Astryx 0.7.17 withLock, through the
 * sync's upstream-layout locks); `again` is the command a busy refusal
 * suggests. `fn` gets the held locks.
 */
export async function withThemeLock(cwd, slug, fn, {again = null} = {}) {
  try {
    return await withThemeLocks(cwd, [themeLockName(slug)], fn, {again});
  } catch (error) {
    if (error?.code === 'ERR_THEME_BUSY' || error?.code === 'ERR_WRITE_FAILED') {
      throw Object.assign(new ThemeEditorError(error.message, error.suggestions ?? [], error.code), {lockLost: /took over/.test(error.message)});
    }
    throw error;
  }
}

export {refuseIfLockLost};

/** A compile or copy refusal as the editor's error: its first line, its code and its lines. */
export function editorBuildError(error, slug) {
  if (error instanceof ThemeEditorError) return error;
  const message = String(error?.message ?? error)
    .split('\n')[0]
    .replace(/^themes\/[^/]+\/[^/]+\.settings\.json: settings\[\d+\]:? /, '');
  const text = /Nothing was changed\.?$/.test(message) ? message : `${message} Nothing was changed.`;
  const code = error?.refusal?.code ?? (error?.code && /^ERR_[A-Z_]+$/.test(error.code) && error.code !== 'ERR_THEME_COPY' ? error.code : E.ERR_THEME_INVALID);
  const suggestions = error?.suggestions?.length ? error.suggestions : [{name: `${P} show ${slug}`, reason: 'do this instead'}];
  return new ThemeEditorError(text, suggestions, code);
}

/**
 * Build the theme from its settings and write its app copy (the local
 * compile and sync, under the held locks). Returns what the build wrote
 * and what it said.
 */
export async function buildTheme(cwd, slug, held = []) {
  const copyBefore = fs.existsSync(themeFiles(cwd, slug).appCopy);
  let result;
  // Core's own development warnings while the build renders its samples
  // (a sample page's string theme) are no word about this theme.
  const {warn} = console;
  console.warn = (...args) => {
    if (typeof args[0] === 'string' && args[0].startsWith('[astryx] ')) return;
    warn(...args);
  };
  try {
    result = await buildThemeEditorOutputs(cwd, slug, held);
  } catch (error) {
    throw editorBuildError(error, slug);
  } finally {
    console.warn = warn;
  }
  const {plan, changes} = result;
  // A tokens/ folder the build emptied (the last color undone) goes too.
  try {
    fs.rmdirSync(path.join(themeFiles(cwd, slug).dir, 'tokens'));
  } catch {
    // Not there, or it holds something.
  }
  const copyDir = `src/themes/${slug}/`;
  const wroteCopy = changes.filter(c => c.path.startsWith(copyDir) && c.reason !== 'obsolete' && !c.path.endsWith('.syntrofic-theme-editor.json'))
    .map(c => c.path).sort();
  const warnings = plan.warnings.filter(w => w !== plan.appCopyStale);
  // A check note (what cannot be measured, a look-alike) is no problem:
  // the result says it as a note (Astryx 0.7.17 isCheckNote).
  // The compile's list carries its notes by their words: what was not
  // checked, what the base theme draws itself, and a look-alike.
  const textOf = p => p.problem ?? p.text ?? String(p);
  const isNote = p => p.note === true || /^not checked|^the base theme's |^the destructive button \(.+?\) looks like the primary button /.test(textOf(p));
  const asProblem = p => ({problem: textOf(p), fix: p.fix ?? null});
  const all = plan.colorProblems ?? [];
  const fresh = plan.newColorProblems ?? [];
  return {
    changes,
    warnings,
    problems: all.filter(p => !isNote(p)).map(asProblem),
    checkNotes: all.filter(isNote).map(textOf),
    newProblems: fresh.filter(p => !isNote(p)).map(asProblem),
    newCheckNotes: fresh.filter(isNote).map(textOf),
    // The build's notes as a result names them: the palette's notes on
    // moved shades (show's colorNotes), and the rest, without the sync's
    // own lineage notes, which every change makes.
    colorNotes: warnings.filter(w => /^--[\w-]+ /.test(w)),
    notes: warnings.filter(w => !/^--[\w-]+ /.test(w) && !/^The build lineage /.test(w)),
    appCopyStale: plan.appCopyStale ?? null,
    firstAppCopy: !copyBefore && wroteCopy.length ? wroteCopy : null,
  };
}

/** The `appCopyStale` field a result carries when the app copy was not written. */
export function appCopyStaleField(build) {
  if (!build?.appCopyStale) return {};
  return {appCopyStale: build.appCopyStale.replace(/then the next synchronization writes it\.$/, 'then any set or show writes it.')};
}

/**
 * The theme's colors as show reports them (Astryx 0.7.17 colorsReport),
 * from the color files the build wrote: the vibrancy, and each color with
 * its seed and the shade each token uses in each mode.
 */
export function colorsReport(cwd, slug, data, res) {
  const f = themeFiles(cwd, slug);
  let colors;
  let config;
  try {
    colors = JSON.parse(fs.readFileSync(path.join(f.dir, `${slug}.colors.json`), 'utf8'));
    config = JSON.parse(fs.readFileSync(path.join(f.dir, 'palette.config.json'), 'utf8'));
  } catch {
    return {vibrancy: null, colors: [], colorNotes: []};
  }
  const modes = modesOf(data);
  const exact = new Map();
  for (const fam of config.families ?? []) {
    for (const a of fam.anchors ?? []) if (a.policy === 'exact') exact.set(`${fam.id}|${a.mode}|${a.stop}`, true);
  }
  const report = [];
  for (const [id, scale] of Object.entries(colors.palette ?? {})) {
    const tokens = {};
    const used = [];
    for (const m of modes) {
      for (const list of Object.values(colors.uses?.[id]?.[m] ?? {})) for (const t of list) if (!used.includes(t)) used.push(t);
    }
    // The mapping's own order (fill, on, muted, on-muted, text, icon,
    // border, focus ring), then any other token the color feeds.
    const word = id === 'accent' ? null : id === 'danger' ? 'error' : id;
    const fill = word ? `--color-${word}` : '--color-accent';
    const on = word ? `--color-on-${word}` : '--color-on-accent';
    const canonical = word
      ? [fill, on, `--color-${word}-muted`, `--color-on-${word}-muted`, `--color-text-${word}`, `--color-icon-${word}`, `--color-border-${word}`]
      : [fill, on, '--color-accent-muted', '--color-text-accent', '--color-icon-accent', '--focus-outline-color'];
    const blackOrWhite = res && modes.every(m => /^#(?:000000|ffffff)$/i.test(res[m]?.[on] ?? ''));
    const order = id === 'neutral' ? used : [
      ...canonical.filter(t => used.includes(t) || (t === on && blackOrWhite)),
      ...used.filter(t => !canonical.includes(t)),
    ];
    for (const t of order) {
      tokens[t] = modes.map(m => {
        const stop = Object.entries(colors.uses?.[id]?.[m] ?? {}).find(([, list]) => list.includes(t))?.[0];
        if (stop == null) {
          const v = String(res?.[m]?.[t] ?? '').toLowerCase();
          return `${m} ${v === '#000000' ? 'black' : 'white'} ${v}`;
        }
        return `${m} ${stop} ${scale[m]?.[stop]}${t === fill && exact.has(`${id}|${m}|${stop}`) ? ' (your exact color)' : ''}`;
      }).join(', ');
    }
    report.push({color: id, seed: colors.seeds?.[id] ?? null, tokens});
  }
  return {vibrancy: config.vibrancy ?? 50, colors: report};
}

let coreTools;
/** Core's token resolver, loaded once through Vite as the compile loads Core. */
async function loadCoreTokens() {
  if (coreTools) return coreTools;
  const {createServer} = await import('vite');
  const loader = await createServer({
    root: repositoryRoot, configFile: false, logLevel: 'silent', appType: 'custom',
    optimizeDeps: {noDiscovery: true, include: []},
    server: {middlewareMode: true, watch: null, ws: false},
  });
  try {
    const file = path.join(repositoryRoot, 'packages/core/src/theme/tokens.ts');
    coreTools = await loader.ssrLoadModule('/@fs' + file.split(path.sep).join('/'));
  } finally {
    await loader.close();
  }
  return coreTools;
}

/**
 * The theme's resolved tokens in light and dark, read from its built
 * module (Astryx 0.7.17 resolvedTokens), with the tokens each part sets
 * for itself on `parts`.
 */
export async function resolvedTokens(cwd, slug) {
  const f = themeFiles(cwd, slug);
  const source = fs.readFileSync(f.js, 'utf8');
  const theme = descriptorFromCompiledModule(source, {binding: themeBinding(slug)});
  const {resolveThemeTokens} = await loadCoreTokens();
  const asText = m => Object.fromEntries(Object.entries(m ?? {}).map(([k, v]) => [k, typeof v === 'string' ? v : String(v)]));
  const out = {light: asText(resolveThemeTokens(theme, {mode: 'light'})), dark: asText(resolveThemeTokens(theme, {mode: 'dark'}))};
  const parts = {};
  for (const [target, blocks] of Object.entries(theme?.components ?? {})) {
    for (const block of Object.values(blocks ?? {})) {
      for (const [k, v] of Object.entries(block ?? {})) if (k.startsWith('--') && typeof v === 'string') (parts[target] ??= {})[k] = v;
    }
  }
  Object.defineProperty(out, 'parts', {value: parts, enumerable: false});
  return out;
}

/** The custom properties a built stylesheet sets on its parts, by rule (Astryx 0.7.17 partTokenValues). */
function partTokenValues(css) {
  const out = new Map();
  if (!css) return out;
  for (const [, selectorText, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = selectorText.trim();
    if (selector.startsWith('@') || /^(?::scope|:root|html\b)/.test(selector)) continue;
    for (const [, prop, value] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);?/g)) out.set(`${selector}\u0000${prop}`, value.trim());
  }
  return out;
}

function splitTopComma(text) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')') depth--;
    else if (text[i] === ',' && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

/** Each part token whose built value changed between two stylesheets (Astryx 0.7.17 partTokenChanges). */
export function partTokenChanges(before, after, modes) {
  if (!before || !after) return [];
  const was = partTokenValues(before);
  const now = partTokenValues(after);
  const halves = v => {
    const m = /^light-dark\(([\s\S]*)\)$/i.exec(String(v ?? '').trim());
    const parts = m ? splitTopComma(m[1]).map(x => x.trim()) : null;
    return parts && parts.length === 2 ? {light: parts[0], dark: parts[1]} : {light: v, dark: v};
  };
  const order = modes.includes('light') ? ['light', 'dark'] : ['dark', 'light'];
  const out = [];
  for (const key of new Set([...was.keys(), ...now.keys()])) {
    const a = was.get(key);
    const b = now.get(key);
    if (String(a ?? '').toLowerCase() === String(b ?? '').toLowerCase()) continue;
    const [selector, prop] = key.split('\u0000');
    const where = selector.replace(/\.astryx-/g, '').replace(/\s+/g, ' ');
    const [ha, hb] = [halves(a), halves(b)];
    const sides = order.filter(m => String(ha[m] ?? '').toLowerCase() !== String(hb[m] ?? '').toLowerCase());
    const one = sides.length === 2 && ha.light === ha.dark && hb.light === hb.dark;
    for (const m of one ? [order[0]] : sides) out.push(`${prop} on ${where}${one ? '' : ` (${m})`}: ${ha[m] ?? 'unset'} -> ${hb[m] ?? 'unset'}`);
  }
  return out;
}

/** The resolved token changes a build made, as a change lists them (Astryx 0.7.17 commitTheme). */
export function changedTokens(before, after, data) {
  if (!before || !after) return [];
  const modes = modesOf(data);
  const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
  const order = modes.includes('light') ? ['light', 'dark'] : ['dark', 'light'];
  const changed = [];
  for (const m of order) {
    const own = modes.includes(m);
    for (const k of Object.keys(after[m])) {
      if (same(before[m][k], after[m][k])) continue;
      const modal = isModalToken(k);
      if (!modal && m === 'dark') continue;
      if (modal && !own && same(before[m][k], before[modes[0]][k]) && same(after[m][k], after[modes[0]][k])) continue;
      changed.push(`${k}${modal && (modes.length > 1 || !own) ? ` (${m})` : ''}: ${before[m][k]} -> ${after[m][k]}`);
    }
  }
  return changed;
}

// ---------------------------------------------------------------------------
// Preview pages and the lines that say how to see and use the theme.

const previewScript = path.join(repositoryRoot, 'scripts/theme-editor-preview.mjs');

function runPreview(cwd, args) {
  return new Promise(resolvePromise => {
    const child = spawn(process.execPath, [previewScript, ...args], {cwd, stdio: ['ignore', 'pipe', 'pipe']});
    let out = '';
    let err = '';
    child.stdout.on('data', chunk => {
      out += chunk;
    });
    child.stderr.on('data', chunk => {
      err += chunk;
    });
    child.on('close', status => resolvePromise({status, out, err}));
  });
}

const firstError = text => String(text).split('\n').map(l => l.trim()).filter(l => l && !/^(WARN|vite|transforming|rendering|computing|✓|\[)/.test(l)).at(-1) ?? 'the preview did not build';

/**
 * Make the theme's preview pages: preview.html always, sheet.html (or a
 * section's sheet) for show, and with --png the pictures of the sample page
 * and the open overlays. A page of the user's at a page's name is left as
 * it is and named.
 */
export async function renderPages(cwd, slug, {sheet = false, section = null, png = false} = {}) {
  const f = themeFiles(cwd, slug);
  const result = {preview: shown(cwd, f.preview), sheet: null, pictures: [], pictureProblem: null, notChecked: null, notes: []};
  const page = await runPreview(cwd, [slug, '--static']);
  if (page.status !== 0) {
    const cause = firstError(page.err || page.out);
    if (/already exists and was not generated/.test(cause)) {
      result.notes.push(`${shown(cwd, f.preview)} is a file of yours, so the sample page was not made; move it, then run ${P} show ${slug}${png ? ' --png' : ''}`);
    } else {
      result.preview = null;
      result.notChecked = {code: 'ERR_RENDER_FAILED', cause};
    }
  }
  if (sheet) {
    const stem = section ? `sheet-${section}.html` : 'sheet.html';
    const made = await runPreview(cwd, [slug, '--sheet', ...(section ? ['--section', section] : [])]);
    result.sheet = shown(cwd, path.join(f.dir, stem));
    if (made.status !== 0) result.notes.push(`the sheet was not made: ${firstError(made.err || made.out)}`);
  }
  if (png) {
    const problems = [];
    const shot = await runPreview(cwd, [slug, '--static', '--png']);
    if (shot.status === 0) {
      for (const line of shot.out.split('\n')) {
        const file = /^Theme preview: (.+\.png)$/.exec(line.trim())?.[1];
        if (file) result.pictures.push(shown(cwd, file));
      }
    } else problems.push(firstError(shot.err || shot.out));
    const open = await runPreview(cwd, [slug, '--sheet', '--section', 'overlays', '--png']);
    if (open.status === 0) {
      for (const line of open.out.split('\n')) {
        const file = /^Theme preview: (.+\.png)$/.exec(line.trim())?.[1];
        if (file) result.pictures.push(shown(cwd, file));
      }
    } else problems.push(firstError(open.err || open.out));
    if (problems.length) result.pictureProblem = `no picture was taken: ${[...new Set(problems)].join('; ')}`;
  }
  return result;
}

/** Whether this app serves the Playground's theme preview route. */
const previewRoute = cwd => fs.existsSync(path.join(cwd, 'src/website/router.ts'));

/**
 * How to see the theme after a change (Astryx 0.7.17 seeLine): its
 * pictures and the self-contained page, then the app's preview pages.
 */
export function seeLine(cwd, slug, {notChecked = null, pictureProblem = null, pictures = []} = {}) {
  const f = themeFiles(cwd, slug);
  const look = lookAtPictures(pictures);
  const pngNote = pictureProblem
    ? `--png took no pictures: ${pictureProblem}`
    : `${P} show ${slug} --png takes pictures in ${shown(cwd, f.dir)}/ with no dev server (it needs a Playwright or a Chrome)`;
  const own = notChecked
    ? `the change is saved, but the components could not be rendered here (${notChecked.cause}), so ${shown(cwd, f.preview)} still shows the theme as it was and --png takes no pictures until that is fixed`
    : look
      ? `look without changing your app: ${look}`
      : `look without changing your app: ${pictureProblem ? pngNote : `${P} show ${slug} --png writes ${shown(cwd, f.previewPng)} (the sample page, with a tooltip, a menu and a list drawn open below it) and ${shown(cwd, path.join(f.dir, 'sheet-overlays.png'))} (each control at rest, hovered, focused and pressed at its top, then every menu, tooltip, popover and list, drawn open) to open, with no dev server (it needs a Playwright or a Chrome)`}; or open ${shown(cwd, f.preview)} (one self-contained page, current after this change)`;
  const many = editedThemes(cwd).length > 1;
  return previewRoute(cwd)
    ? `${own}; to see it inside your app, ${P} preview add${many ? ` --theme ${slug}` : ''} puts the preview pages there, each at its own URL`
    : `${own}; this app has no routes folder for the preview pages, so ${P} preview ${slug} serves them on a local server`;
}

/** The pictures to open, by name (Astryx 0.7.17 lookAtPictures). */
export function lookAtPictures(files) {
  const named = files.filter(x => /(^|\/)(preview|sheet-overlays)\.png$/.test(x));
  return named.length ? `open ${named.join(' and ')}` : null;
}

/** How to use the theme in this app (Astryx 0.7.17 appWiring and addWiring). */
export function appWiring(cwd, slug, data, build = null) {
  const mode = data.mode === 'light-only' ? 'light' : data.mode === 'dark-only' ? 'dark' : 'system';
  const f = themeFiles(cwd, slug);
  const compile = `${P} compile ${shown(cwd, f.ts)}`;
  if (!build?.appCopyStale && fs.existsSync(f.appCopy)) {
    return [
      `${P} sync ${slug} --register: adds the theme's app copy (src/themes/${slug}/, written again after every build) to the app's theme module, and prints the one-time wiring of that module in the app root; ${P} sync ${slug} --register --default makes it the default`,
      ...(mode === 'system' ? [] : [
        `${slug} is ${mode}-only: give the <Theme> that theme add's wiring puts in the app root mode="${mode}" (<Theme :theme="…" mode="${mode}">); the theme keeps both halves of its colors, so a toast or a lightbox Core draws in the other mode stays readable`,
      ]),
      `every set and undo builds the theme and its app copy again, so the app takes each change; after editing ${shown(cwd, f.ts)} by hand, ${compile} builds both again`,
    ];
  }
  const name = themeBinding(slug);
  return [
    ...(build?.appCopyStale ? [`${build.appCopyStale.replace(/\. The app keeps .*$/, '')}; the steps by hand:`] : []),
    `in the file that renders your app's root (paths below are from the app folder), import the theme and its stylesheets: import {Theme} from '@syntrofic/core/theme'; import {${name}} from './themes/${slug}/${slug}'; import './themes/${slug}/${slug}.css';`,
    `wrap the app in it: <Theme :theme="${name}"${mode === 'system' ? '' : ` mode="${mode}"`}><App /></Theme>`,
    `every set and undo builds ${shown(cwd, f.js)} and ${shown(cwd, f.css)} again, so the app takes each change; after editing ${shown(cwd, f.ts)} by hand, ${compile} builds it again`,
  ];
}

/** Write a file whole: a temp file beside it, then a rename. */
export function writeWhole(file, content) {
  fs.mkdirSync(path.dirname(file), {recursive: true});
  const temp = `${file}.${process.pid}-${Math.random().toString(36).slice(2, 8)}.tmp`;
  fs.writeFileSync(temp, content);
  fs.renameSync(temp, file);
}

/** Remove a `new` marker once the settings are whole. */
export function clearNewMarker(dir) {
  try {
    fs.rmSync(path.join(dir, NEW_MARKER), {force: true});
  } catch {
    // Read-only: the next writing command tries again.
  }
}

/**
 * Save new settings (and the undo step before them) and build the theme,
 * putting the settings and history back when the build is refused (Astryx
 * 0.7.17 commitTheme). `history`: record the settings before as an undo
 * step; `historyAfter`: the history to write instead (a step back pops it).
 * Returns the build and the token changes it made.
 */
export async function commitTheme(cwd, slug, data, {history = true, historyAfter = null, held = []} = {}) {
  const f = themeFiles(cwd, slug);
  refuseLinks(cwd, slug);
  const notes = [];
  const snapBefore = fs.existsSync(f.settings) ? fs.readFileSync(f.settings, 'utf8') : null;
  const historyBefore = fs.existsSync(f.history) ? fs.readFileSync(f.history) : null;
  const read = history ? readHistory(f.history) : {steps: [], dropped: 0};
  if (read.dropped && !read.steps.length) {
    notes.push(`${path.basename(f.history)} was damaged, so a new undo history starts with this change (earlier steps cannot be undone)`);
  } else if (read.dropped) {
    notes.push(`${read.dropped} damaged step${read.dropped > 1 ? 's' : ''} in ${path.basename(f.history)} ${read.dropped > 1 ? 'were' : 'was'} dropped; the ${read.steps.length} after ${read.dropped > 1 ? 'them' : 'it'} can still be undone`);
  }
  const next = settingsText(data);
  const sameAsBefore = snapBefore != null && JSON.stringify({...settingsJson(snapBefore), lifted: undefined}) === JSON.stringify({...savedForm(data), lifted: undefined});
  const noop = history && sameAsBefore;
  let before = null;
  const cssNow = () => {
    try {
      return fs.readFileSync(f.css, 'utf8');
    } catch {
      return null;
    }
  };
  const cssBefore = snapBefore ? cssNow() : null;
  if (snapBefore && fs.existsSync(f.js)) {
    before = await resolvedTokens(cwd, slug).catch(() => {
      notes.push(`the last build (${path.basename(f.js)}) could not be read, so the token changes are not listed; the theme is built again`);
      return null;
    });
  } else if (snapBefore) {
    notes.push(`there was no last build (${path.basename(f.js)} is missing), so the token changes are not listed; the theme is built again`);
  }
  refuseIfLockLost(held);
  writeWhole(f.settings, next);
  if (historyAfter) writeWhole(f.history, JSON.stringify(historyAfter.slice(-HISTORY_STEPS)));
  else if (snapBefore && history && !noop) writeWhole(f.history, JSON.stringify([...read.steps, snapBefore].slice(-HISTORY_STEPS)));
  let build;
  try {
    build = await buildTheme(cwd, slug, held);
  } catch (error) {
    if (!error?.lockLost) {
      if (snapBefore == null) fs.rmSync(f.settings, {force: true});
      else writeWhole(f.settings, snapBefore);
      if (historyBefore == null) fs.rmSync(f.history, {force: true});
      else writeWhole(f.history, historyBefore);
    }
    throw error;
  }
  // The settings record the color config the build wrote, by its hash,
  // as the fixed editor's do (`palette`), so a hand edit of it is told.
  const config = path.join(f.dir, 'palette.config.json');
  const paletteHash = fs.existsSync(config) ? createHash('sha256').update(fs.readFileSync(config)).digest('hex') : null;
  if ((paletteHash ?? null) !== (data.palette ?? null)) {
    const {lifted, palette: _palette, ...rest} = data;
    const saved = {...rest, ...(paletteHash ? {palette: paletteHash} : {}), lifted: lifted ?? []};
    refuseIfLockLost(held);
    writeWhole(f.settings, settingsText(saved));
  }
  clearNewMarker(f.dir);
  let after = null;
  try {
    after = await resolvedTokens(cwd, slug);
  } catch {
    after = null;
  }
  return {
    build,
    // What the build kept (a color file edited by hand); its palette and
    // lineage notes are the build's own, kept on build.warnings.
    notes: [...notes, ...build.notes, ...build.checkNotes.filter(n => n.startsWith('not checked') || build.newCheckNotes.includes(n))],
    changed: changedTokens(before, after, data),
    changedParts: before ? partTokenChanges(cssBefore, cssNow(), modesOf(data)) : [],
    res: after,
    problems: build.problems.map(p => p.problem),
    newProblems: build.newProblems.map(({problem, fix}) => ({problem, fix})),
    unchanged: noop,
  };
}

const PREVIEW_MARK = '<!-- Generated by Syntrofic theme editor preview. -->';
const SHEET_STAMP = /<!-- astryx: sheet of build ([0-9a-f]{16}) -->/;
const STALE_MARK = '<!-- astryx: stale -->';

/** A hash of a theme's built stylesheet and module, or null when either is missing. */
function buildHash(cwd, slug) {
  const f = themeFiles(cwd, slug);
  try {
    return createHash('sha256').update(fs.readFileSync(f.css)).update('\0').update(fs.readFileSync(f.js)).digest('hex').slice(0, 16);
  } catch {
    return null;
  }
}

const ownPage = file => {
  try {
    return fs.lstatSync(file).isFile() && fs.readFileSync(file, 'utf8').startsWith(PREVIEW_MARK);
  } catch {
    return false;
  }
};

/** Record on a sheet the build it shows (Astryx 0.7.17 stampSheet). */
export function stampSheet(cwd, slug, file) {
  const hash = buildHash(cwd, slug);
  if (!hash || !ownPage(file)) return;
  const html = fs.readFileSync(file, 'utf8').replace(SHEET_STAMP, '');
  writeWhole(file, `${html.trimEnd()}\n<!-- astryx: sheet of build ${hash} -->\n`);
}

/**
 * Put a notice at the top of a sheet the last change made out of date
 * (once), or take it off a sheet made from the build there is now
 * (Astryx 0.7.17 markSheetStale). Returns whether it is out of date.
 */
function markSheetStale(cwd, slug, file) {
  if (!ownPage(file)) return false;
  const html = fs.readFileSync(file, 'utf8');
  const made = SHEET_STAMP.exec(html)?.[1];
  if (made && made === buildHash(cwd, slug)) {
    if (html.includes(STALE_MARK)) writeWhole(file, html.replace(new RegExp(`${STALE_MARK}<div[^>]*>[\\s\\S]*?</div>`), ''));
    return false;
  }
  if (html.includes(STALE_MARK)) return true;
  const section = /^sheet-([a-z-]+)\.html$/.exec(path.basename(file))?.[1];
  const again = `${P} show ${slug}${section ? ` --section ${section}` : ''}`;
  const banner = `${STALE_MARK}<div style="position:sticky;top:0;z-index:9999;padding:8px 12px;background:#fff3cd;color:#3d2c00;font:14px system-ui,sans-serif;border-bottom:1px solid #e0c870">This sheet shows ${slug} as it was before the last change. Run ${again} to make it again.</div>`;
  const at = html.search(/<body[^>]*>/i);
  writeWhole(file, at < 0 ? banner + html : html.replace(/<body[^>]*>/i, m => `${m}${banner}`));
  return true;
}

/** The sheets a change made out of date, as the result says it (Astryx 0.7.17 previewAfter). */
function sheetStaleField(cwd, slug) {
  const f = themeFiles(cwd, slug);
  const sheetStale = markSheetStale(cwd, slug, f.sheet);
  const sectionsStale = (fs.existsSync(f.dir) ? fs.readdirSync(f.dir) : [])
    .filter(n => /^sheet-[a-z-]+\.html$/.test(n) && markSheetStale(cwd, slug, path.join(f.dir, n)));
  if (sheetStale && !sectionsStale.length) return {sheetStale: `sheet.html shows ${slug} as it was before this change; ${P} show ${slug} makes it again`};
  if (!sectionsStale.length) return {};
  return {sheetStale: `${[...(sheetStale ? ['sheet.html'] : []), ...sectionsStale].join(', ')} show ${slug} as it was before this change; ${[
    ...(sheetStale ? [`${P} show ${slug} makes sheet.html again`] : []),
    ...sectionsStale.map(n => `${P} show ${slug} --section ${n.replace(/^sheet-|\.html$/g, '')} makes ${n} again`),
  ].join(', ')}`};
}

/** The preview fields every change result carries (Astryx 0.7.17 previewAndRoute). */
export async function previewFields(cwd, slug, build, {png = false} = {}) {
  const pages = await renderPages(cwd, slug, {png});
  return {
    pages,
    fields: {
      preview: pages.preview,
      pictures: pages.pictures,
      pictureProblem: pages.pictureProblem,
      notChecked: pages.notChecked,
      ...sheetStaleField(cwd, slug),
      previewStale: [],
      see: seeLine(cwd, slug, {
        notChecked: pages.preview == null ? (pages.notChecked ?? {code: 'ERR_THEME_NOT_CHECKED', cause: 'no preview was rendered'}) : null,
        pictureProblem: png && !pages.pictures.length ? pages.pictureProblem : null,
        pictures: pages.pictures,
      }),
      ...(build?.firstAppCopy ? {appCopy: {wrote: build.firstAppCopy}} : {}),
      ...appCopyStaleField(build),
    },
  };
}
