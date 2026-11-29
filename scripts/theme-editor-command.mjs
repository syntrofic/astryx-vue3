// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file The Syntrofic theme editor's command name, refusal shape and output.
 * @input Command results and refusals of `syntrofic theme editor`.
 * @output The run prefix every printed command uses, the error the editor
 *   throws, and the text and JSON projections of Astryx 0.7.17
 *   clients/cli/commands/experimental/theme.mjs, formatters/index.mjs,
 *   lib/cli-error.mjs and foundation/response/json.mjs.
 * @position scripts/ — imported by the editor commands, the compile, the
 *   sync, the contrast checks and `scripts/syntrofic.mjs`.
 */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

/** How a person runs the theme editor here: every printed command starts so. */
export const THEME_EDITOR_PREFIX = 'syntrofic theme editor';
/** The lookup command, named once. */
export const THEME_EDITOR_HOW = `${THEME_EDITOR_PREFIX} how`;
/** The pinned Astryx 0.7.17 prefix this editor's commands stand in for. */
export const UPSTREAM_THEME_EDITOR_PREFIX = 'astryx experimental theme editor';

/**
 * Text with the pinned CLI's editor commands written as this editor runs
 * them: the bare `astryx experimental theme editor` prefix and the one a
 * project's runner prints (`npx @astryxdesign/cli@0.7.17 experimental theme
 * editor`). The one substitution an oracle comparison makes.
 * @param {string} text
 */
export function syntroficEditorCommands(text) {
  return String(text)
    .replace(/(?:(?:npx|pnpm (?:exec|dlx)|yarn(?: dlx)?|bunx) )?@astryxdesign\/cli(?:@[\w.-]+)? experimental theme editor/g, THEME_EDITOR_PREFIX)
    .split(UPSTREAM_THEME_EDITOR_PREFIX).join(THEME_EDITOR_PREFIX);
}

/**
 * The pinned editor's output as this editor prints it: the documented
 * substitutions an oracle comparison makes, and the only ones.
 * - the editor prefix (syntroficEditorCommands);
 * - `theme add <t>` and `theme use <t>` (the app theme module) are
 *   `syntrofic theme editor sync <t> --register [--default]`;
 * - `astryx experimental theme compile` is `syntrofic theme editor compile`;
 * - a new app for the preview pages (`experimental theme preview app`) is
 *   the local preview server, `syntrofic theme editor preview <t>`;
 * - `experimental theme preview add|list|remove` are
 *   `syntrofic theme editor preview add|list|remove`;
 * - React's `<Theme theme={…}>` is Vue's `<Theme :theme="…">`;
 * - the init notice a project without Astryx's agent guide prints first
 *   is not printed.
 * @param {string} text
 */
export function oracleToSyntrofic(text) {
  const runner = String.raw`(?:(?:npx|pnpm (?:exec|dlx)|yarn(?: dlx)?|bunx) @astryxdesign\/cli(?:@[\w.-]+)? |astryx )`;
  return syntroficEditorCommands(String(text)
    .replace(/^Astryx is not set up in this project yet\.[^\n]*\n(?:\n)?/m, '')
    .replace(new RegExp(`this app has no routes folder for the preview pages, so ${runner}experimental theme preview app \\S+ --theme (\\S+) makes a new app with them`, 'g'),
      `this app has no routes folder for the preview pages, so ${THEME_EDITOR_PREFIX} preview $1 serves them on a local server`)
    .replace(new RegExp(`${runner}theme add ([a-z][a-z0-9-]*)`, 'g'), `${THEME_EDITOR_PREFIX} sync $1 --register`)
    .replace(new RegExp(`${runner}theme use ([a-z][a-z0-9-]*)`, 'g'), `${THEME_EDITOR_PREFIX} sync $1 --register --default`)
    .replace(new RegExp(`${runner}experimental theme compile`, 'g'), `${THEME_EDITOR_PREFIX} compile`)
    .replace(new RegExp(`${runner}experimental theme preview (add|list|remove)`, 'g'), `${THEME_EDITOR_PREFIX} preview $1`)
    .replace(/\bastryx docs theme\b/g, 'syntrofic docs theme')
    .replace(/\bastryx --version\b/g, 'syntrofic --version')
    .replace(/<Theme theme=\{(…|\.\.\.)\}/g, '<Theme :theme="$1"'));
}

/** One shell argument, quoted only when it needs it (Astryx 0.7.17 quoteCommandArgument, POSIX). */
export function quoteCommandArgument(value) {
  const text = String(value);
  if (/^[A-Za-z0-9@/._-]+$/u.test(text)) return text;
  return `'${text.replace(/'/gu, `'\\''`)}'`;
}

/** The stable codes the editor's refusals carry (Astryx 0.7.17 error-codes.mjs). */
export const ERROR_CODES = Object.freeze({
  ERR_UNKNOWN: 'ERR_UNKNOWN',
  ERR_UNKNOWN_SUBCOMMAND: 'ERR_UNKNOWN_SUBCOMMAND',
  ERR_INVALID_OPTION: 'ERR_INVALID_OPTION',
  ERR_INVALID_ARGUMENT: 'ERR_INVALID_ARGUMENT',
  ERR_MISSING_ARGUMENT: 'ERR_MISSING_ARGUMENT',
  ERR_UNKNOWN_THEME: 'ERR_UNKNOWN_THEME',
  ERR_FILE_EXISTS: 'ERR_FILE_EXISTS',
  ERR_WRITE_FAILED: 'ERR_WRITE_FAILED',
  ERR_THEME_INVALID: 'ERR_THEME_INVALID',
  ERR_THEME_LOAD: 'ERR_THEME_LOAD',
  ERR_THEME_STALE: 'ERR_THEME_STALE',
  ERR_THEME_BAD_VALUE: 'ERR_THEME_BAD_VALUE',
  ERR_THEME_BUSY: 'ERR_THEME_BUSY',
  ERR_THEME_NOT_SET: 'ERR_THEME_NOT_SET',
  ERR_THEME_NOTHING_TO_UNDO: 'ERR_THEME_NOTHING_TO_UNDO',
  ERR_THEME_UNKNOWN_THING: 'ERR_THEME_UNKNOWN_THING',
  ERR_THEME_UNKNOWN_TOKEN: 'ERR_THEME_UNKNOWN_TOKEN',
  ERR_THEME_UNKNOWN_PART: 'ERR_THEME_UNKNOWN_PART',
  ERR_THEME_UNKNOWN_STATE: 'ERR_THEME_UNKNOWN_STATE',
  ERR_NOT_AVAILABLE: 'ERR_NOT_AVAILABLE',
});

/** A refusal: its message, the commands that work instead, and its code (Astryx 0.7.17 AstryxError). */
export class ThemeEditorError extends Error {
  /**
   * @param {string} message
   * @param {Array<{name: string, reason?: string}>} [suggestions]
   * @param {string} [code]
   */
  constructor(message, suggestions = [], code = ERROR_CODES.ERR_UNKNOWN) {
    super(message);
    this.name = 'ThemeEditorError';
    this.suggestions = suggestions;
    this.code = code;
  }
}

/**
 * Refuse with the editor's tail (Astryx 0.7.17 _settings.mjs refuse): each
 * `run` line is a command to do instead (`cmd  # why` gives the why), each
 * did-you-mean follows, and the message ends with "Nothing was changed."
 * @param {string} code
 * @param {string} message
 * @param {{run?: Array<string | {name: string, reason?: string}>, didYouMean?: string[], fix?: string, also?: string[]}} [extra]
 * @returns {never}
 */
export function refuse(code, message, extra = {}) {
  const suggestions = [];
  for (const r of extra.run ?? []) {
    if (typeof r !== 'string') {
      suggestions.push(r);
      continue;
    }
    const [line, comment] = r.split(/\s{2,}#\s*/);
    suggestions.push({name: line.trim(), reason: comment ? `do this instead: ${comment.trim()}` : 'do this instead'});
  }
  for (const d of extra.didYouMean ?? []) suggestions.push({name: d, reason: 'did you mean'});
  const tail = [
    extra.fix ? `Fix: ${extra.fix}.` : '',
    ...(extra.also ?? []).map(a => `${a.replace(/\.$/, '')}.`),
    'Nothing was changed.',
  ].filter(Boolean).join(' ');
  throw new ThemeEditorError(`${message} ${tail}`, suggestions, code);
}

// ---------------------------------------------------------------------------
// Text formatters (Astryx 0.7.17 clients/cli/formatters/index.mjs).

const BULLET = '-';
const WRAP_WIDTH = 120;
const INLINE_LEAD_MAX = 32;
const WIDE_CHAR = /[\u1100-\u115f\u2e80-\u303e\u3041-\u33ff\u3400-\u4dbf\u4e00-\u9fff\ua000-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]/u;

function displayWidth(s) {
  let width = 0;
  for (const ch of String(s)) width += WIDE_CHAR.test(ch) ? 2 : 1;
  return width;
}

/** A rendered block of output; `emit` joins blocks with a blank line. */
export class Block {
  #text;
  constructor(text) {
    this.#text = text;
  }
  toString() {
    return this.#text;
  }
}

const isEmpty = v => v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0);
const renderValue = v => (Array.isArray(v) ? v.map(x => String(x)).join(', ') : String(v));
const toAscii = s => String(s)
  .replace(/[\u2014\u2013]/g, '-')
  .replace(/[\u2018\u2019]/g, "'")
  .replace(/[\u201C\u201D]/g, '"')
  .replace(/\u2026/g, '...')
  .replace(/\u2192/g, '->')
  .replace(/\u2190/g, '<-')
  .replace(/\u00a0/g, ' ');

function wrapLine(line, width, indent) {
  if (displayWidth(line) <= width) return line;
  const lead = /^\s*/.exec(line)?.[0] ?? '';
  const tokens = [];
  let gap = '';
  let word = '';
  const flush = () => {
    if (word === '') return;
    tokens.push({text: word, gap});
    gap = '';
    word = '';
  };
  for (const ch of line.slice(lead.length)) {
    if (ch === ' ') {
      flush();
      gap = ' ';
    } else if (WIDE_CHAR.test(ch)) {
      flush();
      tokens.push({text: ch, gap});
      gap = '';
    } else {
      word += ch;
    }
  }
  flush();
  const out = [];
  let current = lead;
  tokens.forEach(({text: token, gap: before}, i) => {
    const joined = i === 0 ? current + token : current + before + token;
    if (i > 0 && displayWidth(joined) > width && current.trim() !== '') {
      out.push(current);
      current = indent + token;
    } else {
      current = joined;
    }
  });
  out.push(current);
  return out.join('\n');
}

function wrapText(input, {width = WRAP_WIDTH, indent = ''} = {}) {
  return String(input).split('\n').map(line => wrapLine(line, width, indent)).join('\n');
}

export const section = (heading, subtitle) => new Block(toAscii(subtitle ? `${heading}\n${subtitle}` : String(heading)));
export const text = content => new Block(toAscii(String(content)));

export function list(items) {
  const hang = ' '.repeat(BULLET.length + 1);
  const rendered = items.map(item => {
    const lines = Array.isArray(item) ? item : String(item).split('\n');
    const [head = '', ...rest] = lines;
    return [`${BULLET} ${head}`, ...rest.map(l => `${hang}${l}`)].join('\n');
  });
  const multiline = rendered.some(r => r.includes('\n'));
  return new Block(toAscii(rendered.join(multiline ? '\n\n' : '\n')));
}

export function record(obj, options = {}) {
  const keys = (options.fields ?? Object.keys(obj)).filter(k => !options.omit?.includes(k) && !isEmpty(obj[k]));
  const label = k => options.labels?.[k] ?? k;
  const keyWidth = keys.reduce((max, k) => Math.max(max, label(k).length), 0);
  const lines = keys.map(k => `${`${label(k)}:`.padEnd(keyWidth + 2)}${renderValue(obj[k])}`);
  return new Block(toAscii(lines.join('\n')));
}

function inlineRecords(items, options) {
  const [lead, ...rest] = (options.fields ?? [...new Set(items.flatMap(o => Object.keys(o ?? {})))])
    .filter(k => !options.omit?.includes(k));
  if (lead == null) return new Block('');
  const leads = items.map(o => (isEmpty(o[lead]) ? '' : renderValue(o[lead])));
  const column = Math.min(Math.max(0, ...leads.map(l => displayWidth(l))), INLINE_LEAD_MAX);
  const indent = ' '.repeat(column + 2);
  const lines = items.map((o, i) => {
    const tail = toAscii(rest.filter(k => !isEmpty(o[k])).map(k => renderValue(o[k])).join(' - '));
    if (tail === '') return toAscii(leads[i]);
    const head = toAscii(`${leads[i].padEnd(column)}  `);
    const [first, ...more] = wrapText(tail, {width: Math.max(20, WRAP_WIDTH - displayWidth(head))}).split('\n');
    return [head + first, ...more.map(line => indent + line)].join('\n');
  });
  return new Block(lines.join('\n'));
}

export function records(items, options = {}) {
  if (options.layout === 'inline') return inlineRecords(items, options);
  return new Block(items.map(o => record(o, options).toString()).filter(Boolean).join('\n\n'));
}

// ---------------------------------------------------------------------------
// The editor's text projection of a result (Astryx 0.7.17
// clients/cli/commands/experimental/theme.mjs).

const isEmptyValue = v => v == null || v === '' || (Array.isArray(v) && v.length === 0);

/** One value as record text: lists comma-joined, objects as `key: value` pairs, empty as `none`. */
export function shownValue(v) {
  if (isEmptyValue(v)) return 'none';
  if (Array.isArray(v)) return v.map(x => (x && typeof x === 'object' ? shownValue(x) : String(x))).join(', ') || 'none';
  if (typeof v === 'object') return Object.entries(v).map(([k, x]) => `${k}: ${shownValue(x)}`).join('; ');
  return String(v);
}

/** One object as record fields: a nested object's own fields join the record. */
export function flatRecord(o) {
  const out = {};
  for (const [k, v] of Object.entries(o)) {
    if (Array.isArray(v) && !v.length) continue;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const inner = Object.entries(v);
      if (inner.some(([, x]) => x && typeof x === 'object' && !Array.isArray(x))) {
        for (const [name, x] of inner) out[name] = shownValue(x);
      } else Object.assign(out, flatRecord(v));
    } else out[k] = shownValue(v);
  }
  return out;
}

/** The text projection of a result's data, with field names that match its JSON keys. */
export function project(data) {
  const plain = {};
  const parts = [];
  for (const [k, v] of Object.entries(data)) {
    if (Array.isArray(v) && !v.length) continue;
    if (isEmptyValue(v) || (v !== null && typeof v !== 'object')) {
      plain[k] = shownValue(v);
    } else if (Array.isArray(v) && typeof v[0] !== 'object') {
      const joined = v.join(', ');
      if (v.length <= 3 && joined.length <= 80) plain[k] = joined;
      else parts.push(section(`${k}:`), list(v.map(String)));
    } else if (Array.isArray(v)) {
      const items = v.map(flatRecord);
      const prose = items.some(o => Object.values(o).some(x => x.length > 100));
      parts.push(section(`${k}:`), records(items, prose ? {} : {layout: 'inline'}));
    } else {
      const entries = Object.entries(v);
      if (entries.every(([, x]) => x === null || typeof x !== 'object' || (Array.isArray(x) && typeof x[0] !== 'object'))) {
        parts.push(section(`${k}:`), record(flatRecord(Object.fromEntries(entries))));
      } else {
        const head = {};
        const nested = [];
        for (const [name, x] of entries) {
          if (Array.isArray(x) && !x.length) continue;
          if (x === null || typeof x !== 'object') head[`${k} ${name}`] = shownValue(x);
          else if (Array.isArray(x) && typeof x[0] !== 'object') {
            const joined = x.join(', ');
            if (x.length <= 3 && joined.length <= 80) head[`${k} ${name}`] = joined;
            else nested.push(section(`${k} ${name}:`), list(x.map(String)));
          } else {
            const items = Array.isArray(x) ? x : [x];
            nested.push(section(`${k} ${name}:`), records(items.map(flatRecord)));
          }
        }
        if (Object.keys(head).length) parts.push(record(head));
        parts.push(...nested);
      }
    }
  }
  return [record(plain), ...parts];
}

/** How many problems the text shows before it counts the rest. */
const PROBLEMS_SHOWN = 8;

/** A list the text cuts after the first few, counting the rest; the JSON has every item. */
export function cappedList(items, jsonHas = 'every one') {
  const rest = items.length - PROBLEMS_SHOWN;
  return [list(items.slice(0, PROBLEMS_SHOWN)), ...(rest > 0 ? [`and ${rest} more (--json lists ${jsonHas})`] : [])];
}

/** Problems, one to an item: what is wrong, then the command that fixes it. */
export function problemList(problems) {
  return cappedList(problems.map(p => (p.fix ? [p.problem, `fix: ${p.fix}`] : p.problem)), 'every one, each with its fix');
}

/** The plain fields of a change's data, with its problems as a cut list. */
export function changeFields(data) {
  const {problems, ...rest} = data;
  return [
    ...project(rest),
    ...(Array.isArray(problems) && problems.length ? [section('problems:'), ...cappedList(problems)] : []),
  ];
}

/** The parts a theme's changes did not reach, counted near the top. */
export function missedLine(d) {
  const {missed = 0, missedParts = missed, missedOn = [], missedWhere = []} = d;
  const named = missedWhere.length ? missedWhere : missedOn;
  if (!missed) return [];
  return [record({
    missed: `${missed} miss${missed > 1 ? 'es' : ''} on ${missedParts} part${missedParts > 1 ? 's' : ''} the theme's changes did not reach${named.length ? ` (${named.slice(0, 6).join(', ')}${named.length > 6 ? `, and ${named.length - 6} more` : ''})` : ''}: each still shows the base theme's own look there. Keep each one, or bring it in line with your changes: show lists the first misses with their lines, and show --json has every one`,
  })];
}

/** The other values an undo removed with the one named, or nothing. */
function alsoRemovedText(d) {
  const also = d.alsoRemoved ?? [];
  if (!also.length) return '';
  return ` and ${also.map(x => JSON.stringify(x.value)).join(', ')} (it was listed ${also.length === 1 ? 'twice' : `${also.length + 1} times`})`;
}

/** One line for a setting (Astryx 0.7.17 describe). */
export function describeSetting(s) {
  const where = s.on
    ? ` on ${s.on}${s.only ? ' only' : ''}${s.when ? ` when ${s.when}` : ''}${s.state ? ` :${s.state}` : ''}`
    : s.mode ? ` (whole theme, ${s.mode} mode only)` : ' (whole theme)';
  const value = s.value === undefined ? '(no value)' : s.value;
  return `${s.thing} = ${value}${where}${s.mode && s.on ? ` [${s.mode} only]` : ''}`;
}

/** The receipt of a change: a status line, then the change data (Astryx 0.7.17 changeBlocks). */
export function changeBlocks(r) {
  const d = r.data;
  const s = {
    ...d.setting,
    value: typeof d.setting.value !== 'string' ? d.setting.value
      : d.setting.value.replace(/[\u00A0\u00AB\u00BB\u2000-\u200B\u2018-\u201F\u2039\u203A\u202F\u3000\u300C-\u300F]/g,
        c => `\\${c.codePointAt(0)?.toString(16).toUpperCase()} `),
  };
  const unchanged = (d.notes ?? []).some(n => n.startsWith('no change: '));
  const drawnAlready = (d.notes ?? []).some(n => n.startsWith('no change: ') && n.includes(' already draws '));
  const done = unchanged && d.action === 'set'
    ? drawnAlready
      ? `[no change] ${d.theme}: ${describeSetting(s)} already shows; nothing written`
      : `[ok] ${d.theme}: ${describeSetting(s)} was already set; nothing changed`
    : d.was != null
      ? `[ok] ${d.theme}: ${s.thing} ${d.was} -> ${s.value}`
      : `[ok] ${d.theme}: ${d.action === 'set' ? describeSetting(s) : `removed ${describeSetting(s)}${alsoRemovedText(d)}; now ${d.now ?? "the base theme's value"} applies`}`;
  const {newProblems = [], leftOut = [], missed: _missed, missedParts: _missedParts, missedOn: _missedOn, missedWhere: _missedWhere, ...rest} = d;
  const status = newProblems.length ? `${done}, but it made ${newProblems.length} new problem${newProblems.length > 1 ? 's' : ''}:` : done;
  return [
    status,
    ...(newProblems.length ? problemList(newProblems) : []),
    ...(leftOut.length ? [list(leftOut.map(x => [x.note, ...x.run]))] : []),
    ...missedLine(d),
    ...changeFields(rest),
  ];
}

/** The text of `show`: the theme, its settings, colors, misses, files and problems (Astryx 0.7.17 showBlocks). */
export function showBlocks(d) {
  const {settings, colors = [], colorNotes = [], colorFiles, unreached, missed = [], problems: _problems, openProblems = [], look, ...rest} = d;
  const [head, ...others] = project(rest);
  const lookLine = look ? record({look}) : [];
  const partCount = new Set(missed.map(m => m.part)).size;
  const hidden = missed.slice(6);
  const missedNames = new Set(missed.map(m => m.part));
  const still = (unreached ?? []).filter(p => !missedNames.has(p)).length;
  const hiddenParts = new Set(hidden.map(m => m.part)).size;
  const said = [
    hidden.length ? `${hidden.length} more miss${hidden.length > 1 ? 'es' : ''} (on ${hiddenParts} part${hiddenParts > 1 ? 's' : ''})` : '',
    still ? `${still} more part${still > 1 ? 's' : ''} whose fill or text color is still the base's` : '',
  ].filter(Boolean);
  const fixable = openProblems.filter(p => p.fix).length;
  return [
    lookLine,
    head,
    ...(settings.length ? [section('settings:'), records(settings.map(s => flatRecord(s)))] : []),
    ...others,
    ...(colors.length ? [section('colors:'), ...colors.flatMap(c => [record({color: c.color, seed: c.seed}), record(c.tokens)])] : []),
    ...(colorNotes.length ? [section('colorNotes:'), list(colorNotes)] : []),
    ...(missed.length ? [
      section(`missed (${missed.length} miss${missed.length > 1 ? 'es' : ''} on ${partCount} part${partCount > 1 ? 's' : ''} the theme's own changes did not reach; each line reaches one):`),
      missed.slice(0, 6).map(m => `- ${m.part}${m.state ? ` (${m.state})` : ''}: ${m.why}\n  line: ${m.line}`).join('\n'),
    ] : []),
    ...(said.length ? [record({unreached: `${said.join(', and ')} (show --json lists each)`})] : []),
    colorFiles ? [section('colorFiles:'), record(colorFiles)] : record({colorFiles: 'none'}),
    openProblems.length ? [
      section(`openProblems: ${openProblems.length} the theme has now${fixable === openProblems.length
        ? '; each fix line fixes one'
        : fixable ? `; ${fixable} with a fix line that fixes it, the rest with none (no one line fixes those alone)` : '; none has a fix line (no one line fixes these alone)'}`),
      ...problemList(openProblems),
    ] : [],
    lookLine,
  ].flat();
}

/** A result saved but not checked leads with a warning line naming the cause. */
export function notCheckedLine(result) {
  const n = result?.data?.notChecked;
  return n ? [`[warn] saved, not checked (${n.code}): ${n.cause}`] : [];
}

/** Text with C0 control characters and DEL shown as escapes, so typed text cannot drive the terminal. */
export const escapeControls = value => String(value).replace(
  // eslint-disable-next-line no-control-regex
  /[\u0000-\u0008\u000b-\u001f\u007f]/g,
  c => `\\u${`000${c.charCodeAt(0).toString(16)}`.slice(-4)}`,
);

// ---------------------------------------------------------------------------
// Output (Astryx 0.7.17 formatters emit, json.mjs jsonOut/jsonError and
// cli-error.mjs cliError).

const repositoryRoot = fileURLToPath(new URL('..', import.meta.url));
const readVersion = file => {
  try {
    return JSON.parse(readFileSync(file, 'utf8')).version ?? null;
  } catch {
    return null;
  }
};

/** The release that answered: this CLI, the Core it builds with, and which copy it was. */
export function answeredBy() {
  return {
    cli: readVersion(`${repositoryRoot}package.json`) ?? '0.0.0',
    core: readVersion(`${repositoryRoot}packages/core/package.json`),
    copy: 'project',
  };
}

/** Print blocks, a blank line between them, each block's text made plain ASCII. */
export function emit(blocks, write = line => console.log(line)) {
  const body = blocks.filter(b => b !== null && b !== undefined && b !== false && !(Array.isArray(b) && !b.length))
    .flat()
    .map(b => toAscii(String(b)))
    .filter(s => s.length > 0)
    .join('\n\n');
  write(body);
}

/** The success envelope of a result, as `--json` prints it. */
export function jsonEnvelope(response) {
  const envelope = {apiVersion: 1, type: response.type};
  if (response.package !== undefined) envelope.package = response.package;
  envelope.data = response.data;
  envelope.meta = {...(response.meta ?? {}), answeredBy: answeredBy()};
  return envelope;
}

/** The error envelope, as `--json` prints a refusal. */
export function jsonErrorEnvelope(message, suggestions, code) {
  return {
    apiVersion: 1,
    error: message,
    code: code ?? ERROR_CODES.ERR_UNKNOWN,
    ...(suggestions?.length ? {suggestions} : {}),
  };
}

/**
 * Print a refusal and set exit code 1: the JSON envelope on stdout with
 * --json, else `Error: <message>` and each suggestion on stderr.
 */
export function printError(error, {json = false, out = console.log, err = console.error} = {}) {
  const message = escapeControls(error?.message ?? String(error));
  const suggestions = (error?.suggestions ?? []).map(x => ({...x, name: escapeControls(x.name)}));
  const code = error?.code && /^ERR_[A-Z_]+$/.test(error.code) ? error.code : ERROR_CODES.ERR_UNKNOWN;
  if (json) {
    out(JSON.stringify(jsonErrorEnvelope(message, suggestions, code), null, 2));
  } else {
    const lines = [`Error: ${message}`];
    if (suggestions.length) {
      lines.push('');
      for (const s of suggestions) lines.push(s.reason ? `  ${s.name}  (${s.reason})` : `  ${s.name}`);
    }
    for (const line of lines) err(line);
  }
  process.exitCode = 1;
}

/**
 * Run one editor call: a refusal becomes the error output, a result goes
 * to JSON or to `render`. A change (new, set, undo) prints its status line
 * alone with --detail compact|brief or --dense.
 */
export async function runEditorCall(call, render, {json = false, detail, dense = false} = {}) {
  let result;
  try {
    result = await call();
  } catch (error) {
    if (!(error instanceof ThemeEditorError) && !(error?.suggestions && error?.code)) {
      if (!error?.code || !/^ERR_[A-Z_]+$/.test(error.code)) throw error;
    }
    printError(error, {json});
    return null;
  }
  if (json) {
    console.log(JSON.stringify(jsonEnvelope(result), null, 2));
    return result;
  }
  const change = ['themeEdit.set', 'themeEdit.undo', 'themeEdit.new'].includes(result?.type);
  const short = change && (detail === 'compact' || detail === 'brief' || dense);
  const lines = [...notCheckedLine(result), ...render(result)];
  emit(short ? lines.slice(0, notCheckedLine(result).length + 1) : lines);
  return result;
}
