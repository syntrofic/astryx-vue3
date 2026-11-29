// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file `syntrofic theme editor undo`: step back one change, or remove one
 *   setting; the result says what applies instead.
 * @input A theme name, an optional setting (thing and value) and its scope
 *   flags (`--on`, `--when`, `--state`, `--mode`, `--only`), and `--png`.
 * @output Vue adaptation of Astryx 0.7.17 api/theme-edit/_edit.mjs
 *   themeEditUndo/undoTheme and the removal half of `change('undo')`:
 *   the undo history in themes/<slug>/<slug>.history.json (the settings
 *   text before each change, oldest first, 80 kept), the settings put
 *   back, the theme built again by the local compile and sync under the
 *   theme's lock.
 * @position scripts/ — routed by scripts/syntrofic.mjs.
 */
import fs from 'node:fs';
import {readColor} from './theme-editor-css-color.mjs';
import {
  E, HISTORY_STEPS, P, ThemeEditorError, commitTheme, describe, editedThemes, isDialName, isKnownToken, keyOf,
  loadTheme, namesSetting, namesSettingAsTyped, nearest, previewFields, quoteCommandArgument, readHistory, refuse,
  scopeFlags, settingsJson, settingsRemade, shown, slugOk, themeFiles, typoNear, undoArgs, withThemeLock,
} from './theme-editor-edit.mjs';
import {EDITOR_DIALS as DIALS, normalizeEntry} from './theme-editor-settings.mjs';
import {editorCssProperties} from './theme-editor-value-validation.mjs';
import {censusPartNames} from './theme-editor-set.mjs';

export {HISTORY_STEPS, readHistory};

const PALETTE_DIALS = ['accent', 'neutral', 'success', 'warning', 'danger', 'info'];

/** Two settings texts the same, their build record and lifted keys aside. */
function sameSettings(a, b) {
  const [x, y] = [settingsJson(a), settingsJson(b)];
  return x !== undefined && y !== undefined &&
    JSON.stringify({...x, lifted: 0, built: 0}) === JSON.stringify({...y, lifted: 0, built: 0});
}

/** What a step back from `after` to `before` takes back (Astryx 0.7.17 stepTakesBack). */
export function stepTakesBack(after, before) {
  const now = new Map(before.settings.map(s => [keyOf(s), s]));
  const was = new Map(after.settings.map(s => [keyOf(s), s]));
  const took = [];
  for (const [k, s] of was) {
    const back = now.get(k);
    if (!back) took.push(describe(s));
    else if (back.value !== s.value) took.push(`${describe(s)} (back to ${back.value})`);
  }
  for (const [k, s] of now) if (!was.has(k)) took.push(`the removal of ${describe(s)}`);
  if ((after.like ?? 'none') !== (before.like ?? 'none')) took.push(`base ${after.like ?? 'none'} (back to ${before.like ?? 'none'})`);
  if ((after.mode ?? 'both') !== (before.mode ?? 'both')) took.push(`mode ${after.mode ?? 'both'} (back to ${before.mode ?? 'both'})`);
  return took;
}

/** Whether a saved value is the one typed: the same text, or the same color. */
function valueIs(saved, typed) {
  const a = String(saved ?? '').trim().toLowerCase();
  const b = String(typed).trim().toLowerCase();
  if (!a || !b) return false;
  if (a === b) return true;
  const [ca, cb] = [readColor(a), readColor(b)];
  return Boolean(ca && cb && JSON.stringify(ca) === JSON.stringify(cb));
}

// A value is compared as `set` reads it: case, spacing around commas,
// slashes and parentheses, and the quote style are not part of it
// (Astryx 0.7.17 norm).
const normValue = x =>
  String(x)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/\s*([,()/])\s*/g, '$1')
    .replace(/'/g, '"')
    .replace(/^"|"$/g, '');

/** Whether a saved modal entry holds the typed value (Astryx 0.7.17 holds: the exact reading, the setting's own read, or the same color). */
function modalEntryHolds(held, typed, s) {
  return normValue(held.value) === normValue(typed) ||
    normValue(held.value) === normValue(String(s.value ?? '')) ||
    valueIs(held.value, typed) && (readColor(String(typed).trim()) != null);
}

const modeWiringNotes = (slug, before, after) => {
  const one = m => (m === 'light-only' ? 'light' : m === 'dark-only' ? 'dark' : null);
  const [was, now] = [one(before), one(after)];
  if (was === now) return [];
  return [
    ...(was ? [`if the app's <Theme> was given mode="${was}" for ${slug}, take it out${now ? ` (or make it mode="${now}")` : ''}: with it the app stays ${was}, whatever the system asks for`] : []),
    ...(now && !was ? [`the app shows ${slug} in ${now} mode when its <Theme> is given mode="${now}": \`${P} sync ${slug} --register\` records the theme and its mode, and the wiring it prints passes it (mode={themeModes[defaultThemeSlug] ?? 'system'}), so nothing else is needed; give it yourself only where the app renders <Theme> on its own. The theme keeps both halves of its colors, so a toast or a lightbox Core draws in the other mode stays readable`] : []),
  ];
};

/** One step back (Astryx 0.7.17 undoTheme with no thing). */
async function stepBack(cwd, theme, {png}, held) {
  const f = themeFiles(cwd, theme);
  let current = null;
  let repair = null;
  try {
    current = loadTheme(cwd, theme).data;
  } catch (error) {
    if (!(error instanceof ThemeEditorError && error.code === E.ERR_THEME_INVALID)) throw error;
    repair = (error.suggestions ?? []).map(x => x.name).filter(n => !/ show /.test(` ${n} `) && !/ undo /.test(` ${n} `));
    if (!repair.length) repair = [`${P} new ${theme}`];
    let text = '';
    try {
      text = fs.readFileSync(f.settings, 'utf8');
    } catch {
      text = '';
    }
    if (text && !settingsRemade(settingsJson(text)) && !readHistory(f.history).steps.length) throw error;
  }
  const {steps: history, dropped} = readHistory(f.history);
  if (!history.length && dropped) {
    refuse(E.ERR_THEME_INVALID, `${theme}.history.json is damaged, so there is no step to go back to.`, {
      fix: `move ${shown(cwd, f.history)} out of the theme folder (it is kept as it is): the next change starts a new history, and your settings stay as they are`,
      run: repair ?? [`${P} show ${theme}`],
    });
  }
  if (!history.length) {
    refuse(E.ERR_THEME_NOTHING_TO_UNDO, `Nothing to undo: ${theme} has no earlier change${repair ? `, and ${theme}.settings.json cannot be read` : ''}.`,
      {run: repair ?? [`${P} show ${theme}`]});
  }
  const nowText = fs.readFileSync(f.settings, 'utf8');
  while (history.length && sameSettings(history[history.length - 1], nowText)) history.pop();
  if (!history.length) {
    refuse(E.ERR_THEME_NOTHING_TO_UNDO, `Nothing to undo: ${theme} has no earlier change (the last step equals the settings now).`, {run: [`${P} show ${theme}`]});
  }
  const prevText = history.pop();
  const prev = settingsJson(prevText);
  if (!prev || !Array.isArray(prev.settings)) {
    refuse(E.ERR_THEME_INVALID, `The settings before the last change, in ${theme}.history.json, are damaged: it is not a settings object.`, {
      fix: `move ${shown(cwd, f.history)} out of the theme folder (it is kept as it is): the next change starts a new history, and your settings stay as they are`,
      run: [`${P} show ${theme}`],
    });
  }
  prev.name = theme;
  delete prev.built;
  let stepsLeft = 0;
  {
    let at = JSON.stringify(prev);
    for (let i = history.length - 1; i >= 0; i--) {
      if (!sameSettings(history[i], at)) {
        stepsLeft++;
        at = history[i];
      }
    }
  }
  const committed = await commitTheme(cwd, theme, prev, {history: false, historyAfter: history, held});
  const undone = current ? [] : [`the damaged ${theme}.settings.json is replaced by the settings before the last change`];
  const now = new Map(prev.settings.map(s => [keyOf(s), s]));
  const was = new Map((current?.settings ?? []).map(s => [keyOf(s), s]));
  for (const [k, s] of was) {
    const back = now.get(k);
    if (!back) undone.push(`removed ${describe(s)}`);
    else if (back.value !== s.value) undone.push(`${describe(s)} is back to ${back.value}`);
  }
  if (current) for (const [k, s] of now) if (!was.has(k)) undone.push(`put back ${describe(s)}`);
  undone.push(...committed.notes);
  if (current && (current.like ?? 'none') !== (prev.like ?? 'none')) undone.push(`base ${current.like ?? 'none'} is back to ${prev.like ?? 'none'}`);
  if (current && (current.mode ?? 'both') !== (prev.mode ?? 'both')) {
    undone.push(`mode ${current.mode ?? 'both'} is back to ${prev.mode ?? 'both'}`);
    undone.push(...modeWiringNotes(theme, current.mode, prev.mode));
  }
  const {fields} = await previewFields(cwd, theme, committed.build, {png});
  const took = current ? stepTakesBack(current, prev) : [];
  const undid = took.length === 0 ? 'the last change' : took.length === 1 ? took[0] : `${took.length} changes: ${took.join('; ')}`;
  let next = null;
  {
    const at = JSON.stringify(prev);
    for (let i = history.length - 1; i >= 0; i--) {
      if (!sameSettings(history[i], at)) {
        const before = settingsJson(history[i]);
        const back = before && typeof before === 'object' && Array.isArray(before.settings) ? stepTakesBack(prev, before) : [];
        if (back.length) next = `the change before this, ${back.join('; ')}, is next; undo again to take it back too`;
        break;
      }
    }
  }
  return {
    type: 'themeEdit.undo',
    data: {
      theme,
      action: 'step',
      undid,
      undone,
      ...(next ? {next} : {}),
      settings: prev.settings.length,
      stepsLeft,
      changedTokens: committed.changed,
      changedPartTokens: committed.changedParts,
      problems: committed.problems,
      newProblems: committed.newProblems,
      ...fields,
    },
  };
}

/** Undo of the base or the mode: back to what the theme was made with (Astryx 0.7.17 undoTheme). */
async function undoBaseOrMode(cwd, theme, thing, options, held) {
  const {data: now} = loadTheme(cwd, theme);
  const historyFile = themeFiles(cwd, theme).history;
  const {steps, dropped} = readHistory(historyFile);
  const [first] = steps;
  const noHistory = !fs.existsSync(historyFile);
  const reachesStart = (steps.length > 0 && steps.length < HISTORY_STEPS) || (!noHistory && steps.length === 0 && dropped === 0);
  const made = settingsJson(first) ?? now;
  const of = d => (thing === 'base' ? (d?.like ?? 'none') : (d?.mode ?? 'both'));
  const changedBack = steps.some(step => of(settingsJson(step)) !== of(now));
  if (of(made) === of(now)) {
    refuse(E.ERR_THEME_NOT_SET, reachesStart && changedBack
      ? `${thing} is back at ${of(now)}, the ${thing} ${theme} was made with (it was changed and changed back), so there is nothing to undo for it.`
      : reachesStart
        ? `${thing} was never changed: it is ${of(now)}, as ${theme} was made.`
        : noHistory
          ? `${thing} is ${of(now)}, and ${theme} has no saved change (it has had none since it was made, or its history was deleted), so there is no earlier ${thing} to go back to.`
          : `${thing} is ${of(now)}, and ${theme}'s history does not reach back to how it was made, so there is no earlier ${thing} to go back to. Set the ${thing} you want with \`${P} set ${theme} ${thing} …\` instead.`,
    {run: [`${P} show ${theme}`]});
  }
  const next = structuredClone(now);
  if (thing === 'base') {
    if (of(made) === 'none') delete next.like;
    else next.like = of(made);
  } else next.mode = of(made);
  const committed = await commitTheme(cwd, theme, next, {history: true, held});
  const {fields} = await previewFields(cwd, theme, committed.build, {png: options.png});
  const setting = {thing, value: of(made), source: 'dial'};
  return {
    type: 'themeEdit.set',
    data: {
      theme, action: 'set', setting, replaced: null, was: of(now),
      notes: [...committed.notes, ...(thing === 'mode' ? modeWiringNotes(theme, now.mode, next.mode) : [])],
      leftOut: [], parts: [], group: null,
      changedTokens: committed.changed, changedPartTokens: committed.changedParts,
      problems: committed.problems, newProblems: committed.newProblems, warnings: [],
      ...fields,
    },
  };
}

/** The words of a `set`/`undo` that gives a setting's scope a value (Astryx 0.7.17 setArgs). */
function setArgs(x, value) {
  return [quoteCommandArgument(String(x.thing)), quoteCommandArgument(value), ...scopeFlags(x)].join(' ');
}

/**
 * What one step back takes back now: the last change in the history,
 * skipping steps that equal the settings as they are (Astryx 0.7.17
 * lastStepTakes).
 */
function lastStepTakes(cwd, slug, now) {
  const {steps} = readHistory(themeFiles(cwd, slug).history);
  const copy = [...steps];
  const nowText = JSON.stringify(now);
  while (copy.length && sameSettings(copy[copy.length - 1], nowText)) copy.pop();
  if (!copy.length) return [];
  const before = settingsJson(copy[copy.length - 1]);
  if (!before || !Array.isArray(before.settings)) return [];
  return stepTakesBack(now, before);
}

/**
 * A list of settings named for undo (`corners, padding`, `corners and
 * accent`, or split across the thing and its value): one undo for each
 * saved setting it names, never a step back. Returns when the text names
 * fewer than two pieces or no saved setting (Astryx 0.7.17 undoList).
 */
function undoList(slug, data, flags, text, code) {
  const things = [...new Set(data.settings.map(x => String(x.thing).toLowerCase()))];
  const words = text.toLowerCase().split(/\s*,\s*|\s+(?:and|&)\s+|\s+/).filter(Boolean);
  if (words.length < 2) return;
  // A setting named twice is named once.
  const pieces = [...new Set(words)];
  // Of a setting saved in several scopes, those in the scope typed (a
  // part, a state) when it has any there.
  const inScope = x => ['on', 'when', 'state', 'mode'].every(k => !flags[k] || x[k] === flags[k]);
  const listed = pieces.map(w => {
    const meant = things.includes(w) ? w : nearest(w, things)[0];
    const all = data.settings.filter(x => String(x.thing).toLowerCase() === meant);
    const scoped = all.filter(inScope);
    return {w, entries: scoped.length ? scoped : all};
  });
  // A list names two saved settings or more (or one twice); with one,
  // the rest is its value (`accent red`), read as set reads it.
  const named = listed.filter(l => l.entries.length).length;
  if (!named || (pieces.length > 1 && named < 2)) return;
  // A word that is the value a listed setting holds (`corners pill
  // accent`) is that setting's value, never a setting the theme lacks.
  const heldValues = new Set(listed.flatMap(l => l.entries.map(x => String(x.value ?? '').toLowerCase())));
  const none = listed.filter(l => !l.entries.length && !heldValues.has(l.w)).map(l => l.w);
  const count = named + none.length;
  const seen = new Set();
  const entries = listed.flatMap(l => l.entries).filter(x => {
    const k = keyOf(x);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  throw new ThemeEditorError(
    `"${text}" names ${pieces.length === 1 ? `${pieces[0]} more than once` : `${count} settings`}; undo removes one setting at a time${none.length ? ` (${slug} sets no ${none.join(' or ')})` : ''}. Nothing was changed.`,
    entries.map(x => ({
      name: `${P} undo ${slug} ${undoArgs(x)}`,
      reason: `removes ${describe({...x, value: '?'}).replace(' = ?', '')}`,
    })),
    code,
  );
}

/** Whether a word names a saved setting (a typo of one too). */
function makesNamesSaved(data) {
  const things = [...new Set(data.settings.map(x => String(x.thing).toLowerCase()))];
  return w => {
    const t = String(w).trim().toLowerCase();
    return things.includes(t) || nearest(t, things).length > 0;
  };
}

/**
 * The validation half of `undo`'s input reading (Astryx 0.7.17
 * checkSetting with unset=true): what the thing is, and the scope the
 * flags name. Throws the refusal the oracle gives; returns the row the
 * removal looks up.
 */
function validateUndoEntry(slug, thing, value, flags) {
  const t = thing.trim();
  if (t.startsWith('--') && /=/.test(t)) {
    const [name, ...rest] = t.split('=');
    refuse(E.ERR_MISSING_ARGUMENT, `Give the token and its value as two words: ${name} ${rest.join('=')}.`, {});
  }
  const low = t.toLowerCase();
  const dial = isDialName(low);
  const token = low.startsWith('--');
  const prop = !dial && !token && editorCssProperties().has(low);
  if (!dial && !token && !prop && low !== 'base' && low !== 'mode')
    refuse(E.ERR_THEME_UNKNOWN_THING, `"${t}" is not a dial, a token, or a CSS property.`, {});
  if (token && !isKnownToken(low) && !isKnownToken(t))
    refuse(E.ERR_THEME_UNKNOWN_TOKEN, `"${t}" is not a design token.`, {});
  const otherFlags = [
    ...(flags.when != null ? [`--when ${quoteCommandArgument(flags.when)}`] : []),
    ...(flags.state != null ? [`--state ${quoteCommandArgument(flags.state)}`] : []),
    ...(flags.mode != null ? [`--mode ${quoteCommandArgument(flags.mode)}`] : []),
    ...(flags.only ? ['--only'] : []),
  ];
  if (flags.on != null) {
    const on = flags.on.trim();
    const parts = censusPartNames();
    if (!parts.includes(on)) {
      const singular = [on.replace(/es$/, ''), on.replace(/s$/, '')].find(w => w !== on && parts.includes(w));
      if (singular)
        refuse(E.ERR_THEME_UNKNOWN_PART, `"${on}" is not a part name; the part is ${singular}.`, {
          run: [`${P} undo ${slug} ${[quoteCommandArgument(t), ...(value != null && value !== '' ? [quoteCommandArgument(value)] : []), `--on ${quoteCommandArgument(singular)}`, ...otherFlags].join(' ')}`],
        });
      refuse(E.ERR_THEME_UNKNOWN_PART, `"${on}" is not a part you can style.`, {});
    }
  }
  if ((flags.when != null || flags.state != null) && flags.on == null)
    refuse(E.ERR_MISSING_ARGUMENT, `--when and --state need --on <part>.`, {});
  if (flags.mode != null && !['light', 'dark'].includes(String(flags.mode).trim().toLowerCase()))
    refuse(E.ERR_THEME_BAD_VALUE, `--mode takes light or dark, not "${flags.mode}".`, {});
  if (prop && flags.on == null)
    refuse(E.ERR_MISSING_ARGUMENT, `${t} is a CSS property, so it needs --on <part|group>. For the whole theme use a dial or a token.`, {});
  return {
    thing: t,
    ...(flags.on != null ? {on: flags.on} : {}),
    ...(flags.when != null ? {when: String(flags.when).split('+').sort().join('+')} : {}),
    ...(flags.state != null ? {state: flags.state} : {}),
    ...(flags.mode != null ? {mode: flags.mode} : {}),
    ...(flags.only ? {only: true} : {}),
  };
}

/**
 * The scope the flags typed name, as a `set|undo <theme> …` line among
 * the offered suggestions reads them back (Astryx 0.7.17 scopeFromLines).
 */
function scopeFromLines(slug, flags, offered) {
  const read = {on: flags.on, when: flags.when, state: flags.state, mode: flags.mode};
  for (const x of offered) {
    const at = x.name.indexOf(' editor ');
    if (at < 0) continue;
    const words = x.name.slice(at + ' editor '.length).split(/\s+/);
    if (!['set', 'undo'].includes(words[0]) || words[1] !== slug) continue;
    for (const k of ['on', 'when', 'state', 'mode']) {
      const n = words.indexOf(`--${k}`);
      if (flags[k] != null && n > 0 && words[n + 1] != null) read[k] = words[n + 1];
    }
    break;
  }
  return read;
}

/** Remove one setting (Astryx 0.7.17 change('undo')). */
async function removeSetting(cwd, theme, options, held) {
  const {data} = loadTheme(cwd, theme);
  const slug = theme;
  const flags = {
    ...(options.on != null ? {on: String(options.on)} : {}),
    ...(options.when != null ? {when: String(options.when)} : {}),
    ...(options.state != null ? {state: String(options.state)} : {}),
    ...(options.mode != null ? {mode: String(options.mode)} : {}),
    ...(options.only ? {only: true} : {}),
  };

  // ------------------------------------------------------------------
  // Input reading (Astryx 0.7.17 change('undo')).
  let thing = String(options.thing ?? '');
  let value = options.value != null && options.value !== '' ? String(options.value) : undefined;
  // One argument holding the thing and its value (`undo t 'corners
  // pill'`): split it as set takes it — the first word names a setting
  // and no other word names a saved one (several are a list of settings).
  if (value == null && !/,|\s(?:and|&)\s/i.test(thing) && !normalizeEntry(thing, undefined).pasted) {
    const pair = /^\s*(\S+)\s+(\S.*?)\s*$/.exec(thing);
    const names = new Set(data.settings.map(x => String(x.thing).toLowerCase()));
    const first = pair ? pair[1].toLowerCase() : '';
    const firstNames =
      names.has(first) ||
      Boolean(DIALS[first]) ||
      first.startsWith('--') ||
      editorCssProperties().has(first) ||
      [...names].filter(n => typoNear(first, n)).length === 1;
    if (pair && firstNames && !pair[2].split(/\s+/).some(w => names.has(w.toLowerCase()))) {
      thing = pair[1];
      value = pair[2];
    }
  }
  // A pasted form (`{"corners": "pill"}`, `corners: pill`, `corners=
  // pill`, a printed line) is read by the one entry reader.
  const entry = normalizeEntry(thing, value);
  thing = entry.thing;
  value = entry.value != null && String(entry.value).trim() !== '' ? String(entry.value) : undefined;
  if (entry.scope) {
    for (const k of ['on', 'when', 'state', 'mode'])
      if (flags[k] == null && entry.scope[k] != null) flags[k] = String(entry.scope[k]);
    if (entry.scope.only) flags.only = true;
  }
  thing = thing.trim();

  // ------------------------------------------------------------------
  // Validation, with the catch-block enrichment the oracle gives.
  const namesSaved = makesNamesSaved(data);
  let s;
  try {
    s = validateUndoEntry(slug, thing, value, flags);
  } catch (e) {
    if (!(e instanceof ThemeEditorError)) throw e;
    // A stored setting named exactly as written is removed even when its
    // thing is no longer one the editor knows (a hand-edited entry).
    const stored = data.settings.find(x =>
      String(x.thing).toLowerCase() === thing.toLowerCase() &&
      (x.on ?? null) === (flags.on ?? null) &&
      (x.when ?? null) === (flags.when ?? null) &&
      (x.state ?? null) === (flags.state ?? null) &&
      (x.mode ?? null) === (flags.mode ?? null) &&
      Boolean(x.only) === Boolean(flags.only));
    if (stored) {
      s = stored;
    } else {
      const typed = thing.toLowerCase();
      const dashed = typed.startsWith('--') ? typed : `--${typed}`;
      const named = new Set([typed, dashed, ...nearest(typed, data.settings.map(x => String(x.thing).toLowerCase()))]);
      const matches = data.settings.filter(x => named.has(String(x.thing).toLowerCase()));
      // A list of settings (`corners, padding`, `corners and accent`),
      // the value word included when it names one: one undo for each.
      undoList(slug, data, flags, value != null && namesSaved(value) ? `${typed} ${String(value).toLowerCase()}` : typed, e.code);
      // The thing and its value swapped (`undo t red accent`): accent is
      // the setting and red its value.
      if (value != null && value !== '') {
        const swapped = data.settings.filter(x => String(x.thing).toLowerCase() === String(value).toLowerCase() && valueIs(x.value, typed));
        if (swapped.length)
          throw new ThemeEditorError(
            `"${thing}" is no setting; ${value} is the setting and ${thing} its value. Nothing was changed.`,
            swapped.slice(0, 5).map(x => ({
              name: `${P} undo ${slug} ${setArgs(x, String(x.value))}`,
              reason: `do this instead: ${x.thing} is the setting and ${thing} its value`,
            })),
            e.code,
          );
      }
      // A value the theme holds typed as the thing (`undo t red`): the
      // undo of the setting that holds it, its value named.
      const holding = (matches.length || (value != null && value !== '') ? [] : data.settings.filter(x => valueIs(x.value, typed)));
      if (holding.length)
        throw new ThemeEditorError(
          `"${thing}" is no setting; ${slug} holds it as the value of ${holding.map(x => describe(x)).join(', ')}. Nothing was changed.`,
          holding.slice(0, 5).map(x => ({
            name: `${P} undo ${slug} ${setArgs(x, String(x.value))}`,
            reason: `do this instead: ${thing} is the value of ${describe(x)}`,
          })),
          e.code,
        );
      // The last error, its undo lines the settings near what was typed.
      const meant = scopeFromLines(slug, flags, e.suggestions ?? []);
      const sameScope = x =>
        (x.on ?? null) === (meant.on ?? null) &&
        (x.when ?? null) === (meant.when ?? null) &&
        (x.state ?? null) === (meant.state ?? null) &&
        (x.mode ?? null) === (meant.mode ?? null);
      const scoped = flags.on != null || flags.when != null || flags.state != null || flags.mode != null;
      const steps = readHistory(themeFiles(cwd, slug).history).steps.length;
      const namesThing =
        isKnownToken(dashed) ||
        data.settings.some(x => x.source === 'property' && String(x.thing).toLowerCase() === typed) ||
        /^[a-z]+(-[a-z]+)+$|^(padding|margin|color|background|border|gap|width|height|opacity)$/.test(typed);
      const nearSetting =
        namesThing ||
        named.size > (dashed === typed ? 1 : 2) ||
        nearest(typed, [...Object.keys(DIALS), ...data.settings.map(x => String(x.thing).toLowerCase())]).length > 0;
      const ordered = [...matches].sort((a, b) => (sameScope(b) ? 1 : 0) - (sameScope(a) ? 1 : 0));
      const suggestions = matches.length
        ? ordered.slice(0, 5).map(x => ({
            name: `${P} undo ${slug} ${undoArgs(x)}`,
            reason: sameScope(x) ? 'do this instead' : `do this instead: ${describe({...x, value: '?'}).replace(' = ?', '')}`,
          }))
        : steps && !nearSetting && /^(all|last)$/.test(typed)
          ? (() => {
              const takes = lastStepTakes(cwd, slug, data);
              return [
                {name: `${P} undo ${slug}`, reason: `step back one change${takes.length ? `, which takes back ${takes.join('; ')}` : ''}`},
                {name: `${P} show ${slug}`, reason: 'see what it sets'},
              ];
            })()
          : [
              ...(e.suggestions ?? []).filter(x => x.name === `${P} undo ${slug} base`),
              {name: `${P} show ${slug}`, reason: 'see what it sets'},
            ];
      throw new ThemeEditorError(
        matches.length && !matches.some(sameScope) && scoped
          ? `${e.message.replace(/\s*Nothing was changed\.$/, '')} ${slug} sets ${matches[0].thing} only where these lines name. Nothing was changed.`
          : e.message,
        suggestions,
        e.code,
      );
    }
  }

  // ------------------------------------------------------------------
  // The removal lookup: the exact key, then the value it holds.
  if (thing === 'headings' && /^tracking$/i.test(String(value ?? '').trim())) s.axis = 'tracking';
  if (s.thing !== 'headings' || s.axis !== 'tracking') {
    // (value stays the value a removal must hold)
  }
  // An undo with no --mode of a setting saved for one mode only: that
  // entry, named with its mode (before its value is checked, so a value
  // it does not hold is refused). Saved for each mode, a typed value
  // picks the entry that holds it; with none typed, one undo each
  // (Astryx 0.7.17 _edit.mjs change's modal undo picking).
  if (!s.mode && !data.settings.some(x => keyOf(x) === keyOf(s))) {
    const modal = data.settings.filter(x =>
      x.thing === s.thing &&
      x.mode &&
      (x.on ?? null) === (s.on ?? null) &&
      (x.when ?? null) === (s.when ?? null) &&
      (x.state ?? null) === (s.state ?? null) &&
      Boolean(x.only) === Boolean(s.only));
    const typedModal = value != null && value !== '' ? String(value) : null;
    const picked = typedModal != null && modal.length > 1
      ? modal.filter(x => modalEntryHolds(x, typedModal, s))
      : modal;
    const named = describe({...s, value: '?'}).replace(' = ?', '').replace(/ \(whole theme\)$/, '');
    if (picked.length === 1) {
      s = {...s, mode: picked[0].mode};
    } else if (modal.length > 1 && typedModal != null && picked.length === 0) {
      refuse(E.ERR_THEME_NOT_SET, `${slug} sets ${named} for each mode on its own (${modal.map(x => `${x.mode}: ${x.value}`).join('; ')}), not ${typedModal}.`, {
        run: modal.map(x => `${P} undo ${slug} ${undoArgs(x)}`),
      });
    } else if (modal.length > 1) {
      refuse(E.ERR_THEME_NOT_SET, `${slug} sets ${named} for each mode on its own (${modal.map(x => `${x.mode}: ${x.value}`).join('; ')}), so undo needs the one to remove: name its --mode.`, {
        run: modal.map(x => `${P} undo ${slug} ${undoArgs(x)}`),
      });
    }
  }
  const k = keyOf(s);
  const typed = value != null && value !== '' && s.axis !== 'tracking' ? String(value) : null;
  // undo <thing> <value> removes the setting only when that is its value.
  if (typed != null) {
    // A word that names a part with a setting of this thing meant --on.
    const onPart = data.settings.find(x => x.thing === s.thing && x.on === typed.trim() && !s.on);
    if (onPart)
      refuse(E.ERR_THEME_NOT_SET, `${typed.trim()} is a part: ${describe(onPart)} is set; name the part with --on.`, {
        run: [`${P} undo ${slug} ${undoArgs(onPart)}`],
      });
    const heldAll = data.settings.filter(x => keyOf(x) === k);
    const heldEntry = heldAll.at(-1);
    if (heldEntry && !heldAll.some(x => valueIs(x.value, typed))) {
      // A value word that names another saved setting (`undo t corners
      // padding`): one undo for each setting named.
      if (namesSaved(typed)) undoList(slug, data, flags, `${thing} ${typed}`, E.ERR_THEME_NOT_SET);
      refuse(E.ERR_THEME_NOT_SET, `The theme sets ${describe(heldEntry)}, not ${typed}.`, {
        run: [`${P} undo ${slug} ${undoArgs(heldEntry)}`],
      });
    }
  }
  const prevIdx = data.settings.findIndex(x => keyOf(x) === k && (typed == null || valueIs(x.value, typed)));
  if (prevIdx < 0) {
    // A value word that names another saved setting (`undo t spacing
    // background-color --on card`): one undo for each setting named,
    // never a line that removes one of them.
    if (typed != null && namesSaved(typed)) undoList(slug, data, flags, `${thing} ${typed}`, E.ERR_THEME_NOT_SET);
    const PAD = /^padding(?:-(?:inline|block|top|right|bottom|left))?$/;
    const family = t => (PAD.test(t) ? 'padding'
      : /^(?:background|border|font|margin|outline|transition|flex|grid|list-style|overflow|place|gap|inset)(?:-|$)/.test(t) ? /^[a-z]+/.exec(t)?.[0] : null);
    const sameFamily = family(s.thing);
    const nearOnes = data.settings.filter(x => x.thing === s.thing || (sameFamily != null && family(x.thing) === sameFamily &&
      (x.on ?? null) === (s.on ?? null) && (x.when ?? null) === (s.when ?? null) && (x.state ?? null) === (s.state ?? null)));
    const near = nearOnes.map(describe);
    const otherHalf = s.thing === 'headings' ? data.settings.find(x => x.thing === 'headings' && x.axis !== s.axis) : null;
    refuse(E.ERR_THEME_NOT_SET, otherHalf
      ? `The theme sets only the headings ${otherHalf.axis ?? 'weight'} half (${describe(otherHalf)}), not its ${s.axis ?? 'weight'}; \`${P} undo ${theme} ${undoArgs(otherHalf)}\` removes the one that is set.`
      : `The theme does not set ${describe({...s, value: '?'}).replace(' = ?', '')}.`,
    {
      also: near.length ? [`settings for ${s.thing}: ${near.join('; ')}${nearOnes.some(x => x.thing === 'padding' && s.thing !== 'padding') ? ' (undoing padding removes all four sides)' : ''}`] : [],
      run: [...nearOnes.slice(0, 3).map(x => `${P} undo ${theme} ${undoArgs(x)}`), `${P} show ${theme}`],
    });
  }
  const next = structuredClone(data);
  const [removed] = next.settings.splice(prevIdx, 1);
  const alsoRemoved = next.settings.filter(x => keyOf(x) === k);
  next.settings = next.settings.filter(x => keyOf(x) !== k);
  const notes = [];
  if (PALETTE_DIALS.includes(removed.thing) && removed.source === 'dial') {
    notes.push(`the ${removed.thing} color is no longer generated, and the tokens it fed go back to the base theme's values`);
    if (!next.settings.some(x => x.source === 'dial' && PALETTE_DIALS.includes(x.thing))) {
      const v = next.settings.findIndex(x => x.source === 'dial' && x.thing === 'vibrancy');
      if (v >= 0) {
        const [vib] = next.settings.splice(v, 1);
        notes.push(`removed ${describe(vib)} too: vibrancy needs a color, and ${removed.thing} was the last one`);
      }
    }
  }
  const committed = await commitTheme(cwd, theme, next, {history: true, held});
  const {fields} = await previewFields(cwd, theme, committed.build, {png: options.png});
  return {
    type: 'themeEdit.undo',
    data: {
      theme, action: 'undo', setting: removed, removed, now: "the base theme's value",
      replaced: null, was: null,
      ...(alsoRemoved.length ? {alsoRemoved} : {}),
      notes: [...notes, ...committed.notes],
      leftOut: [], parts: [], group: null,
      changedTokens: committed.changed, changedPartTokens: committed.changedParts,
      styled: [], kept: [], lifted: [],
      problems: committed.problems, newProblems: committed.newProblems, warnings: [],
      ...fields,
    },
  };
}

/** The command an undo's busy refusal suggests running again. */
function againLine(theme, options) {
  if (!options.thing) return `${P} undo ${theme}${options.png ? ' --png' : ''}`;
  const words = [options.thing, ...(options.value ? [options.value] : [])].map(w => quoteCommandArgument(String(w)));
  const flags = [
    ...(options.on ? [`--on ${options.on}`] : []), ...(options.when ? [`--when ${options.when}`] : []),
    ...(options.state ? [`--state ${options.state}`] : []), ...(options.mode ? [`--mode ${options.mode}`] : []),
    ...(options.only ? ['--only'] : []), ...(options.png ? ['--png'] : []),
  ];
  return `${P} undo ${theme} ${[...words, ...flags].join(' ')}`;
}

/**
 * Step back one change, or remove one setting (Astryx 0.7.17
 * themeEditUndo), under the theme's lock.
 */
export async function themeEditUndo(theme, options = {}) {
  const cwd = options.cwd ?? process.cwd();
  try {
    return await undoTheme(cwd, theme, options);
  } catch (e) {
    if (e instanceof ThemeEditorError && (e.code === E.ERR_INVALID_ARGUMENT || e.code === E.ERR_UNKNOWN_THEME)) {
      const showOf = x => {
        const rest = x.name.startsWith(`${P} show `) ? x.name.slice(`${P} show `.length) : null;
        return rest && !/\s/.test(rest) ? rest : null;
      };
      const settingName = namesSettingAsTyped(theme);
      const shows = (e.suggestions ?? []).filter(x => showOf(x) != null);
      const listed = /[,;|]/.test(String(theme ?? ''));
      const near = (shows.length === 1 && !settingName && !listed ? shows : []).find(x => {
        const n = showOf(x);
        return n != null && n !== theme && slugOk(n) && fs.existsSync(themeFiles(cwd, n).settings);
      });
      const name = near ? showOf(near) : null;
      if (near && name) {
        const words = [
          ...(options.thing ? [options.thing] : []), ...(options.value ? [options.value] : []),
          ...(options.on ? ['--on', options.on] : []), ...(options.when ? ['--when', options.when] : []),
          ...(options.state ? ['--state', options.state] : []), ...(options.mode ? ['--mode', options.mode] : []),
        ].map(w => (String(w).startsWith('--') ? w : quoteCommandArgument(String(w))));
        const stepless = !words.length && !readHistory(themeFiles(cwd, name).history).steps.length;
        e.suggestions = [
          stepless
            ? {name: `${P} show ${name}`, reason: `do this instead: ${name} is a theme here, and ${name} has no earlier change to undo`}
            : {name: `${P} undo ${name}${words.length ? ` ${words.join(' ')}` : ''}`, reason: `do this instead: ${name} is a theme here`},
          ...(e.suggestions ?? []).filter(x => x !== near),
        ];
      } else {
        const firstWord = String(theme ?? '').trim().replace(/^\{\s*"?/, '').split(/[\s:=,;|"]+/)[0];
        const word = firstWord !== String(theme ?? '').trim() && namesSetting(firstWord) ? firstWord : String(theme ?? '');
        const held = namesSetting(word) ? editedThemes(cwd).flatMap(t => {
          try {
            return loadTheme(cwd, t).data.settings.filter(x => x.thing === word.trim().toLowerCase())
              .slice(0, 1).map(x => ({name: `${P} undo ${t} ${undoArgs(x)}`, reason: `do this instead: ${t} sets ${describe(x)}`}));
          } catch {
            return [];
          }
        }) : [];
        const asSetting = held.length > 0 || settingName;
        e.suggestions = [
          ...held,
          ...(e.suggestions ?? [])
            .filter(x => (!x.name.startsWith(`${P} new `) ||
              (x.name === `${P} new ${theme}` && slugOk(theme) && fs.existsSync(themeFiles(cwd, theme).dir))) &&
              !(asSetting && x.name === `${P} show ${theme}`))
            .map(x => {
              const n = showOf(x);
              return n && settingName && !held.length ? {...x, reason: `do this instead: no theme here holds ${theme}; see what ${n} sets`} : x;
            }),
        ];
        if (!e.suggestions.length) {
          e.suggestions = editedThemes(cwd).slice(0, 3).map(n => ({name: `${P} show ${n}`, reason: `do this instead: see what ${n} sets`}));
        }
      }
    }
    throw e;
  }
}

async function undoTheme(cwd, theme, options) {
  const {thing} = options;
  const listed = (thing === 'base' || thing === 'mode') && slugOk(theme) && (() => {
    try {
      return JSON.parse(fs.readFileSync(themeFiles(cwd, theme).settings, 'utf8').replace(/^\uFEFF/, '')).settings.some(x => x?.thing === thing);
    } catch {
      return false;
    }
  })();
  // A name that is no theme here is named before the lock.
  if (typeof theme !== 'string' || !fs.existsSync(themeFiles(cwd, theme).settings)) loadTheme(cwd, theme);
  const again = againLine(theme, options);
  if ((thing === 'base' || thing === 'mode') && !listed) {
    return withThemeLock(cwd, theme, held => undoBaseOrMode(cwd, theme, thing, options, held), {again});
  }
  if (thing != null) return withThemeLock(cwd, theme, held => removeSetting(cwd, theme, options, held), {again});
  const scoped = ['on', 'when', 'state', 'mode'].find(k => options[k] != null);
  if (scoped || options.only) {
    refuse(E.ERR_MISSING_ARGUMENT, `--${scoped ?? 'only'} names where one setting applies; name the setting too, or drop it to step back one change.`, {
      run: [
        ...(() => {
          try {
            return loadTheme(cwd, theme).data.settings
              .filter(x => (scoped ? String(x[scoped] ?? '') === String(options[scoped]) : x.only))
              .slice(0, 3)
              .map(x => `${P} undo ${theme} ${undoArgs(x)}`);
          } catch {
            return [];
          }
        })(),
        readHistory(themeFiles(cwd, theme).history).steps.length ? `${P} undo ${theme}` : `${P} show ${theme}`,
      ],
    });
  }
  return withThemeLock(cwd, theme, held => stepBack(cwd, theme, options, held), {again});
}
