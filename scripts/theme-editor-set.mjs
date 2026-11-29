// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file `syntrofic theme editor set`: change one thing in a theme — a dial,
 *   a design token or a part property — checked against what the components
 *   read, with an undo step, a build and a preview written for every accepted
 *   change.
 * @input `set <theme> <thing> [value...]` with --on/--when/--state/--mode/
 *   --only and --png.
 * @output Vue adaptation of Astryx 0.7.17 api/theme-edit/_edit.mjs
 *   themeEditSet/change/changeOnce: the typed-input reading
 *   (normalizeEntry, the two-bare-colors light-dark reading, the flag
 *   lifting), the checked write in the settings file's own row shape,
 *   history, the build and the result the change renderer prints.
 * @position scripts/ — routed by scripts/syntrofic.mjs.
 */
import fs from 'node:fs';
import {
  E, HOW, LIKE, P, ThemeEditorError,
  appWiring, commitTheme, describe, editedThemes, isModalToken, keyOf, loadTheme, modesOf,
  nearest, needsPart, previewFields, quoteCommandArgument, refuse, scopeFlags, shown, themeFiles,
  undoArgs, withThemeLock,
} from './theme-editor-edit.mjs';
import {EDITOR_DIALS as DIALS, isDial, normalizeEntry, propertySpelling, readEditorSettingsAsMeant, dialNumberEditor, dialWordOfEditor} from './theme-editor-settings.mjs';
import {editorColorPair, editorFixedOpaqueColor, isColorValue, editorColorValueProblem, readColor} from './theme-editor-css-color.mjs';
import {fontPresetKeys} from './theme-editor-font-dial.mjs';
import {editorCssProperties, editorOwnLabel, editorValueLabel, editorValueProblem, pastedDeclarationOracle, readsEditorTyped, coversEditorTyped, withoutCopyDebris, editorRepairReads, coversEditorRepairTyped} from './theme-editor-value-validation.mjs';
import {editorPropertyChecksInput, editorTokenSetNote, coveredPaints, editorStyledChanges, editorDrawnAtRest, partsOf} from './theme-editor-property-checks.mjs';
import {packagedThemeBase} from './theme-editor-packaged-base.mjs';
import {leftOutParts} from './theme-editor-leftout.mjs';
import {editorTypedStateScope} from './theme-editor-component-settings.mjs';
import {isKnownToken, slugOk, themeNameReadings} from './theme-editor-edit.mjs';

// ---------------------------------------------------------------------------
// labelOwned (Astryx 0.7.17 _check.mjs): whether a CSS property pasted before
// a value is one the setting sets — its own label, a property a dial sets, a
// property that reads the token in the census, or, for a color token, a color
// property. The census the checks read is the injected one (production: the
// Vue census; the oracle replay and the CLI's set path: the pinned oracle's,
// which inputFromCensus shares as fixed tables).

/** Properties whose value is one plain color (Astryx 0.7.17 COLOR_PROPS). */
const COLOR_PROPS_OWNED =
  /^(color|background-color|border(-(top|right|bottom|left|block|inline))?-color|outline-color|fill|stroke|caret-color|text-decoration-color)$/;

/** The CSS properties a dial sets, whose pasted declaration is the dial's own value (Astryx 0.7.17 DIAL_PROPERTIES). */
const DIAL_PROPERTIES = {
  corners: w => /^border(-[a-z]+)*-radius$/.test(w),
  spacing: w => /^(padding|margin|gap|row-gap|column-gap)(-[a-z]+)*$/.test(w),
  'text-size': w => w === 'font-size',
  font: w => w === 'font' || w === 'font-family',
  headings: w => w === 'font-weight' || w === 'letter-spacing',
  accent: w => w === 'background' || COLOR_PROPS_OWNED.test(w),
  neutral: w => w === 'background' || COLOR_PROPS_OWNED.test(w),
  success: w => w === 'background' || COLOR_PROPS_OWNED.test(w),
  warning: w => w === 'background' || COLOR_PROPS_OWNED.test(w),
  danger: w => w === 'background' || COLOR_PROPS_OWNED.test(w),
  info: w => w === 'background' || COLOR_PROPS_OWNED.test(w),
};

const kebabProp = p => String(p).replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);

/** The CSS properties anything in the catalog reads a token in (Astryx 0.7.17 compiler propsReading). */
export function censusPropsReading(input, token) {
  const out = new Set();
  for (const t of Object.values(input?.map ?? {})) {
    for (const [prop, v] of Object.entries(t?.own ?? {})) {
      if ((v?.tokens ?? {})[token]) out.add(kebabProp(prop));
    }
    for (const [k, v] of Object.entries(t?.inside ?? {})) {
      if (k === token) for (const p of v) out.add(kebabProp(p));
    }
  }
  return [...out];
}

/** Whether a token is a color token, as the settings compile routes them. */
export const editorIsColorToken = token =>
  /^(?:--color-|--syntax-)|^--focus-outline-color$/.test(token) ||
  /^(?:--link-hover-color|--selectable-card-ring-color|--spinner-(?:track-)?color)$/.test(token);

/**
 * Whether a CSS property pasted before a value is one the setting sets
 * (Astryx 0.7.17 labelOwned): its own label, a property a dial sets, a
 * property that reads the token, or, for a color token, a color property.
 */
export function editorLabelOwned(thing, word, partProperty, input) {
  if (word === thing || editorOwnLabel(thing, word)) return true;
  if (partProperty) return false;
  const dial = String(thing).trim().toLowerCase();
  if (isDial(dial)) return DIAL_PROPERTIES[dial]?.(word) ?? false;
  if (String(thing).startsWith('--')) {
    const censor = input ?? editorPropertyChecksInput();
    return censusPropsReading(censor, thing).some(p => kebabProp(p) === word) ||
      (editorIsColorToken(thing) && (word === 'background' || COLOR_PROPS_OWNED.test(word)));
  }
  return false;
}

/** The part names the editor knows (Astryx 0.7.17: the target keys and the families). */
export function censusPartNames(input) {
  const censor = input ?? editorPropertyChecksInput();
  return [...Object.keys(censor?.target ?? {}), ...Object.keys(censor?.families ?? {})];
}

const MODES = ['both', 'light-only', 'dark-only'];
const PALETTE_DIALS = ['accent', 'neutral', 'success', 'warning', 'danger', 'info'];

// ---------------------------------------------------------------------------
// _vet.mjs (Astryx 0.7.17): the one place every `set` command a refusal
// suggests is read back and checked before it is shown.

/** Split a printed command into its arguments, as a POSIX shell reads them (Astryx 0.7.17 splitCommand); null when the quotes do not close. */
export function splitEditorCommand(line) {
  const out = [];
  let cur = '';
  let has = false;
  for (let i = 0; i < line.length; i += 1) {
    const c = line[i];
    if (c === "'") {
      const end = line.indexOf("'", i + 1);
      if (end < 0) return null;
      cur += line.slice(i + 1, end);
      has = true;
      i = end;
    } else if (c === '"') {
      let j = i + 1;
      for (; j < line.length && line[j] !== '"'; j += 1) {
        if (line[j] === '\\' && j + 1 < line.length) j += 1;
        cur += line[j];
      }
      if (j >= line.length) return null;
      has = true;
      i = j;
    } else if (c === '\\' && i + 1 < line.length) {
      cur += line[i + 1];
      has = true;
      i += 1;
    } else if (/\s/.test(c)) {
      if (has) out.push(cur);
      cur = '';
      has = false;
    } else {
      cur += c;
      has = true;
    }
  }
  if (has) out.push(cur);
  return out;
}

const VET_VALUE_FLAGS = new Set(['on', 'when', 'state', 'mode']);

/** Read a suggested `set <slug> <thing> <value> [flags]` line (Astryx 0.7.17 readSetLine); null when it is not one this check can read. */
export function readSetLine(name, slug) {
  const prefix = `${P} set ${slug} `;
  if (!name.startsWith(prefix)) return null;
  const rest = name.slice(prefix.length);
  if (/<[^>]*>|…/.test(rest)) return null;
  const args = splitEditorCommand(rest);
  if (!args || !args.length) return null;
  const pos = [];
  const flags = {};
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    const m = /^--([a-z]+)(?:=(.*))?$/.exec(a);
    if (m && (VET_VALUE_FLAGS.has(m[1]) || m[1] === 'only') && pos.length) {
      if (m[1] === 'only') {
        flags.only = true;
        continue;
      }
      const v = m[2] ?? args[(i += 1)];
      if (v == null) return null;
      flags[m[1]] = v;
    } else if (m && pos.length) {
      if (m[1] === 'png') continue;
      return null;
    } else pos.push(a);
  }
  if (pos.length > 2 || !pos.length) return null;
  return {thing: pos[0], value: pos[1] ?? '', flags};
}

/** The one input gate (Astryx 0.7.17 allowedLine): an offered value may stand for what was typed only as an exact reading of it. */
const allowedEditorLine = ({offered, typed, thing, mode}) =>
  readsEditorTyped({offered, typed, thing, mode}) === true;

/**
 * Whether a line a refusal offers is a repair of the line refused, by the
 * one input gate (Astryx 0.7.17 repairGate): the same command and theme, no
 * scope that was not typed, and a value in place of the one typed only as
 * an exact reading of it.
 */
export function repairGate(sub, slug, line, name) {
  if (!name.startsWith(`${P} ${sub} ${slug} `)) return false;
  const toSet = l => (sub === 'undo' ? l.replace(`${P} undo `, `${P} set `) : l);
  const was = readSetLine(toSet(line), slug);
  const next = readSetLine(toSet(name), slug);
  if (!was || !next) return true;
  const scopes = ['on', 'when', 'state', 'mode'];
  if (scopes.some(k => next.flags[k] != null && was.flags[k] == null)) return false;
  return (
    sub === 'undo' ||
    next.value === was.value ||
    allowedEditorLine({offered: next.value, typed: was.value, thing: next.thing})
  );
}

/**
 * Follow a suggested command before it is offered (Astryx 0.7.17
 * followLine): the refusal's own repair replaces the line, until the line
 * runs or no repair is offered; `why` then names what is still refused.
 */
export async function followLine(line, check, isRepair) {
  const tried = new Set([line]);
  let now = line;
  for (;;) {
    const refused = await check(now);
    if (!refused) return {line: now, why: null};
    const again = (refused.suggestions ?? []).some(x => x.name === now);
    const next = again
      ? undefined
      : (refused.suggestions ?? []).find(x => isRepair(x.name) && !tried.has(x.name));
    if (!next) {
      return {
        line: now,
        why: refused.message.replace(/\s*Nothing was changed\.$/, ''),
        next: refused.suggestions ?? [],
      };
    }
    now = next.name;
    tried.add(now);
  }
}

// ---------------------------------------------------------------------------
// The typed-input check of one setting before anything is written (Astryx
// 0.7.17 checkSetting's dial and scope arms): what the thing is (a dial, a
// token, a property), where it applies, and whether the value is one the
// setting takes. Throws ThemeEditorError with the oracle's first line and
// the repair lines its refusal carries; returns the row as the editor
// normalizes it (a dial word in lower case, a text-size number without its
// px, a corners size in plain form) on success.

const CORNER_RUNGS = [['square', 0], ['small', 8], ['medium', 10], ['large', 12], ['round', 16], ['pill', 9999]];
const SPACING_RUNGS = [['tight', 0.75], ['compact', 0.875], ['medium', 1], ['roomy', 1.125], ['spacious', 1.25]];
const TEXT_SIZE_RUNGS = [['small', 13], ['medium', 14], ['large', 15], ['larger', 16]];
const HEADING_WEIGHTS = {light: '300', regular: '400', medium: '500', semibold: '600', bold: '700', heavy: '800'};
const HEADING_TRACKING = {tight: '-0.02em', tighter: '-0.04em', normal: '0', wide: '0.02em'};
const SURFACE_WORDS = ['flat', 'outlined', 'raised', 'glass'];
const BUTTON_WORDS = ['solid', 'outline', 'soft', 'caps'];
const TYPE_WORDS = ['compact', 'standard', 'editorial', 'display'];
const TAILWIND_RADIUS = {
  'rounded-none': 'square', 'rounded-sm': '2px', rounded: '4px', 'rounded-md': '6px',
  'rounded-lg': '8px', 'rounded-xl': '12px', 'rounded-2xl': '16px', 'rounded-3xl': '24px', 'rounded-full': 'pill',
};
const NO_ROUNDING = ['none', 'no', 'not-round', 'unround', 'unrounded', 'no-rounding', 'sharp'];
const NO_SPACE = ['none', 'no', 'zero', 'no-space', 'no-spacing'];

function lengthPxLocal(value) {
  const match = /^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)\s*(px|rem|em)?\s*$/i.exec(String(value));
  if (!match) return null;
  const number = Number(match[1]);
  if (!Number.isFinite(number)) return null;
  return (match[2] ?? 'px').toLowerCase() === 'px' ? number : number * 16;
}

function cornersPlainLocal(value) {
  const lower = String(value).trim().toLowerCase();
  if (CORNER_RUNGS.some(([n]) => n === lower)) return lower;
  const px = /\d(px|rem)$/.test(lower) ? lengthPxLocal(lower) : null;
  if (px == null || px < 0) return null;
  return px >= 1000 ? 'pill' : `${Math.round(px * 10000) / 10000}px`;
}

/** The nearest words within the one typo limit, nearest first (the check's closestOf, one reading each). */
function closestOfLocal(typed, list) {
  const near = nearest(String(typed).toLowerCase(), list);
  return near;
}

/**
 * The dial and scope arms of the typed-input check (Astryx 0.7.17
 * checkSetting). `env` carries themeMode, the theme's saved settings
 * (for more/less stepping and the vibrancy no-color rule), the census
 * input and the editor's part names. Returns {thing, value, source, note?,
 * only?} — the row as the editor normalizes it — or throws a
 * ThemeEditorError carrying the oracle's refusal.
 */
function editorCheckTypedSettingValue(thing, value, env = {}) {
  const slug = env.slug ?? 'probe';
  const data = env.data ?? {settings: []};
  const flags = {on: env.on, when: env.when, state: env.state, mode: env.mode, only: env.only};
  const parts = env.parts ?? censusPartNames(env.censusInput);
  let v = String(value ?? '').trim();
  const t = String(thing).trim();
  const dial = isDial(t.toLowerCase()) ? t.toLowerCase() : null;
  const badValue = (message, suggestions, code = E.ERR_THEME_BAD_VALUE) => {
    throw new ThemeEditorError(`${message} Nothing was changed.`, suggestions, code);
  };
  const howLine = w => `${HOW} ${w}`;
  const q = quoteCommandArgument;
  const setL = (th, val, sc = {}) =>
    `${P} set ${slug} ${q(th)} ${q(val)}${sc.on ? ` --on ${sc.on}` : ''}${sc.when ? ` --when ${sc.when}` : ''}${sc.state ? ` --state ${sc.state}` : ''}${sc.mode ? ` --mode ${sc.mode}` : ''}`;

  // What the thing is (Astryx 0.7.17 checkOne's first reading): a dial, a
  // token, a CSS property — anything else is refused before its value.
  const isToken = t.startsWith('--');
  const isProperty = !dial && !isToken && editorCssProperties().has(t.toLowerCase());
  if (!dial && !isToken && !isProperty && t !== 'mode' && t !== 'base') {
    badValue(`"${t}" is not a dial, a token, or a CSS property.`, [
      {name: `${HOW} --list properties`, reason: 'do this instead'},
      {name: `${HOW} --list dials`, reason: 'do this instead'},
    ], 'ERR_THEME_UNKNOWN_THING');
  }
  if (isToken && !isKnownToken(t)) {
    badValue(`"${t}" is not a design token.`, [
      {name: `${HOW} --list tokens`, reason: 'do this instead'},
    ], 'ERR_THEME_UNKNOWN_TOKEN');
  }
  // A part named that is no part (Astryx 0.7.17 ERR_THEME_UNKNOWN_PART).
  if (flags.on && !parts.includes(String(flags.on).trim().toLowerCase()) && !parts.includes(flags.on)) {
    const stem = String(flags.on).split('-')[0];
    badValue(`"${flags.on}" is not a part you can style.`, [
      {name: `${HOW} --list parts ${stem}`, reason: 'do this instead'},
      {name: `${HOW} ${flags.on}`, reason: 'do this instead'},
    ], 'ERR_THEME_UNKNOWN_PART');
  }
  // A property styles nothing without a part (Astryx 0.7.17 checkOne).
  if (isProperty && !flags.on) {
    badValue(`${t} is a CSS property, so it needs --on <part|group>. For the whole theme use a dial or a token.`, [
      {name: howLine(q(t)), reason: 'do this instead'},
    ], E.ERR_MISSING_ARGUMENT);
  }

  // -------------------------------------------------------------------
  // The dial arms. `s` is the row as normalized.
  const s = {thing: dial ?? t, value: v, source: dial ? 'dial' : isToken ? 'token' : 'property'};
  if (flags.on) s.on = flags.on;
  if (dial) {
    const step = v === 'more' || v === 'less';
    // `more`/`less` step only the scaled dials; any other dial refuses them.
    if (step && !['corners', 'spacing', 'text-size', 'vibrancy'].includes(dial)) {
      badValue(`"${v}" steps a dial with a scale (corners, spacing, text-size, vibrancy); ${dial} takes one of ${DIALS[dial].values.replace(/\|/g, ', ')}.`, [
        {name: howLine(dial), reason: 'do this instead'},
      ]);
    }
    if (['surfaces', 'buttons', 'type'].includes(dial)) {
      const ok = DIALS[dial].values.split('|');
      const lower = v.toLowerCase();
      if (!ok.includes(v)) {
        const near = ok.includes(lower) ? [lower] : closestOfLocal(lower, ok);
        // A corner word or a size with a unit is the corners dial; a bare
        // number is no size: the dial's own words, then how.
        const cornerWord = CORNER_RUNGS.some(([n]) => lower.replace(/s$/, '') === n) || (/[a-z%]$/.test(lower) && lengthPxLocal(lower) != null);
        const run = cornerWord
          ? [`${P} set ${slug} corners ${q(CORNER_RUNGS.find(([n]) => lower.replace(/s$/, '') === n)?.[0] ?? lower)}${dial === 'buttons' ? ' --on button' : ''}`]
          : [
              ...(/^[+-]?\d*\.?\d+$/.test(lower) ? ok : []).filter(w => /^[a-z-]+$/.test(w)).slice(0, 4).map(w => `${P} set ${slug} ${dial} ${w}`),
              howLine(dial),
            ];
        const suggestions = [
          ...(/^[+-]?\d*\.?\d+$/.test(lower) && !cornerWord
            ? ok.filter(w => /^[a-z-]+$/.test(w)).slice(0, 4).map(w => ({name: `${P} set ${slug} ${dial} ${w}`, reason: 'do this instead'}))
            : cornerWord
              ? [{name: run[0], reason: 'do this instead'}]
              : []),
          ...(near[0] && !/^[+-]?\d*\.?\d+$/.test(lower) && !cornerWord ? near.map(x => ({name: `${P} set ${slug} ${dial} ${x}`, reason: 'do this instead'})) : []),
          ...(near[0] ? [] : []),
          ...(!cornerWord && !/^[+-]?\d*\.?\d+$/.test(lower) && !near[0] ? [{name: howLine(dial), reason: 'do this instead'}] : []),
          ...(near[0] ? [{name: near[0], reason: 'did you mean'}] : []),
        ];
        badValue(`${dial} takes ${DIALS[dial].values}, not "${v}".`, suggestions.length ? suggestions : [{name: howLine(dial), reason: 'do this instead'}]);
      }
      return {...s, value: v};
    }
    if (dial === 'corners') {
      if (!step) {
        if (withoutCopyDebris(v) !== v && withoutCopyDebris(v)) {
          badValue(`"${v}" holds copy debris (a ;, a comment or !important); corners takes the value alone.`, [
            {name: setL('corners', withoutCopyDebris(v), s), reason: 'do this instead'},
          ]);
        }
        const lower = v.toLowerCase();
        const plain = cornersPlainLocal(v);
        if (plain) {
          const note = /rem$/.test(lower) ? `corners ${v.trim()} is saved as ${plain}` : null;
          return {...s, value: plain, ...(note ? {note} : {})};
        }
        if (NO_ROUNDING.includes(lower)) return {...s, value: 'square'};
        // The readings a refusal carries: a calc() of px, a length, a
        // Tailwind name, a rung said as an English word, a typo of a rung.
        const calc = /^calc\(\s*(\d*\.?\d+)px\s*([*/+-])\s*(\d*\.?\d+)(px)?\s*\)$/.exec(lower);
        const calcPx = calc ? {'*': Number(calc[1]) * Number(calc[3]), '/': Number(calc[1]) / Number(calc[3]), '+': Number(calc[1]) + Number(calc[3]), '-': Number(calc[1]) - Number(calc[3])}[calc[2]] : null;
        const bareNumber = /^[+-]?\d*\.?\d+$/.test(lower);
        const len = calcPx != null && Number.isFinite(calcPx) ? calcPx : bareNumber ? null : lengthPxLocal(lower.replace(/(\d),(\d)/g, '$1.$2'));
        const pct = /^(\d+(?:\.\d+)?)%$/.exec(lower);
        const tw = /^rounded-\[(.+)\]$/.exec(lower)?.[1];
        const rung = CORNER_RUNGS.map(([n]) => n).find(n => lower === `${n}ed` || lower === `${n}d`);
        const tailwindToo = rung && TAILWIND_RADIUS[lower] && TAILWIND_RADIUS[lower] !== rung ? TAILWIND_RADIUS[lower] : null;
        const opposite = rung ?? TAILWIND_RADIUS[lower] ?? (tw && lengthPxLocal(tw) != null ? `${Math.round(Number(lengthPxLocal(tw)) * 100) / 100}px` : null);
        const meant = opposite ??
          (len != null ? (len <= 0 ? 'square' : `${Math.round(len * 100) / 100}px`)
            : pct ? (Number(pct[1]) >= 50 ? 'pill' : null)
              : bareNumber ? null
                : (nearest(lower, CORNER_RUNGS.map(([n]) => n))[0] ?? null));
        const suggestions = [];
        if (bareNumber && Number(lower) >= 1) {
          suggestions.push({name: setL('corners', `${Number(lower)}px`, s), reason: 'do this instead'});
          suggestions.push({name: howLine('corners'), reason: 'do this instead'});
        } else {
          if (meant && typeof meant === 'string') {
            // Upstream runs the meant value as the repair line; Tailwind's
            // own size for the same letters is offered after it.
            const lines = [...new Set([meant, ...(tailwindToo ? [tailwindToo] : [])])];
            for (const x of lines) suggestions.push({name: setL('corners', x, s), reason: 'do this instead'});
            if (!tailwindToo) suggestions.push({name: howLine('corners'), reason: 'do this instead'});
          } else {
            suggestions.push({name: howLine('corners'), reason: 'do this instead'});
          }
        }
        if (rung) suggestions.push({name: rung, reason: 'did you mean'});
        else if (meant && !/^(\d*\.?\d+)px$|^square$|^pill$/.test(meant) && CORNER_RUNGS.some(([n]) => n === meant)) suggestions.push({name: meant, reason: 'did you mean'});
        badValue(`corners takes ${DIALS.corners.values}, not "${v}"${bareNumber ? ' (a number needs its unit: px or rem)' : ''}${tailwindToo ? ` ("${v}" reads as ${rung}; Tailwind's ${lower} class is ${tailwindToo})` : ''}.`, suggestions);
      }
      // more/less stepping: from the value the theme shows now.
      const whole = [...(data.settings ?? [])].reverse().find(x => x.thing === 'corners' && !x.on);
      const current = whole ? String(whole.value) : 'medium';
      const ladder = [...CORNER_RUNGS.flatMap(([n]) => (n === 'pill' ? [['24px', 24], [n, 9999]] : [[n, CORNER_RUNGS.find(([m]) => m === n)?.[1]]]))];
      const pxOf = x => (CORNER_RUNGS.some(([n]) => n === x) ? CORNER_RUNGS.find(([n]) => n === x)[1] : lengthPxLocal(x) ?? 10);
      const shown = pxOf(current);
      const rungPx = ladder.map(([n]) => [n, n === '24px' ? 24 : pxOf(n === 'pill' ? 'pill' : n)]);
      const next = v === 'more' ? rungPx.find(([, n]) => n > shown + 0.01) : [...rungPx].reverse().find(([, n]) => n < shown - 0.01);
      if (!next) {
        badValue(`corners is already at the ${v === 'more' ? 'roundest' : 'squarest'} rung ${s.on ? `on ${s.on}` : 'for the theme'}, so ${v} has nowhere to go.`, [
          {name: setL('corners', v === 'more' ? 'less' : 'more', s), reason: 'do this instead'},
        ], 'ERR_THEME_NO_EFFECT');
      }
      return {...s, value: next[0] === '24px' ? '24px' : next[0]};
    }
    if (dial === 'spacing') {
      if (!step && !SPACING_RUNGS.some(([n]) => n === v)) {
        if (NO_SPACE.includes(v.toLowerCase())) {
          badValue(`spacing scales the theme's space and never removes it; the tightest it goes is ${SPACING_RUNGS[0][0]}. For no space on one part, set padding or gap 0 on it.`, [
            {name: setL('spacing', SPACING_RUNGS[0][0], s), reason: 'do this instead'},
            {name: SPACING_RUNGS[0][0], reason: 'did you mean'},
          ]);
        }
        const near = nearest(v, SPACING_RUNGS.map(([n]) => n));
        badValue(`spacing takes ${DIALS.spacing.values}, not "${v}".`, [
          {name: near[0] ? setL('spacing', near[0], s) : howLine('spacing'), reason: 'do this instead'},
          ...(near.length ? near.map(x => ({name: x, reason: 'did you mean'})) : []),
        ]);
      }
      if (step) {
        const whole = [...(data.settings ?? [])].reverse().find(x => x.thing === 'spacing' && !x.on);
        const current = whole ? String(whole.value) : 'medium';
        const idx = SPACING_RUNGS.findIndex(([n]) => n === current);
        const at = idx >= 0 ? idx : 2;
        const next = v === 'more' ? SPACING_RUNGS[at + 1] : SPACING_RUNGS[at - 1];
        if (!next) {
          badValue(`spacing is already at the ${v === 'more' ? 'roomiest' : 'tightest'} rung, so ${v} has nowhere to go.`, [
            {name: setL('spacing', v === 'more' ? 'less' : 'more', s), reason: 'do this instead'},
          ], 'ERR_THEME_NO_EFFECT');
        }
        return {...s, value: next[0]};
      }
      return {...s, value: v};
    }
    if (dial === 'text-size') {
      if (flags.on) {
        const w = v.trim().toLowerCase();
        const rung = TEXT_SIZE_RUNGS.find(([n]) => n === w)?.[1];
        const px = rung ?? (/^\d+(\.\d+)?(px)?$/.test(w) ? parseFloat(w) : null);
        badValue('text-size applies to the whole theme; for one part use font-size.', [
          {name: px != null && px > 0 ? setL('font-size', `${px}px`, s) : howLine('font-size'), reason: 'do this instead'},
        ]);
      }
      if (step) {
        const whole = [...(data.settings ?? [])].reverse().find(x => x.thing === 'text-size' && !x.on);
        const currentText = whole ? String(whole.value) : 'medium';
        const idx = TEXT_SIZE_RUNGS.findIndex(([n]) => n === currentText);
        const pxNow = idx >= 0 ? null : Number(currentText);
        let next;
        if (idx >= 0) next = v === 'more' ? TEXT_SIZE_RUNGS[idx + 1]?.[0] : TEXT_SIZE_RUNGS[idx - 1]?.[0];
        else if (Number.isFinite(pxNow)) {
          next = v === 'more'
            ? (TEXT_SIZE_RUNGS.find(([, px]) => px > pxNow)?.[0] ?? String(Math.round(pxNow * 1.15)))
            : ([...TEXT_SIZE_RUNGS].reverse().find(([, px]) => px < pxNow)?.[0] ?? String(Math.round(pxNow * 0.87)));
        } else next = v === 'more' ? 'large' : 'small';
        if (next == null) {
          badValue(`text-size is already at the ${v === 'more' ? 'largest' : 'smallest'} rung, so ${v} has nowhere to go.`, [
            {name: setL('text-size', v === 'more' ? 'less' : 'more', s), reason: 'do this instead'},
          ], 'ERR_THEME_NO_EFFECT');
        }
        return {...s, value: String(next)};
      }
      // A decimal in range is saved as the whole pixel it builds, said.
      if (/^\d+\.\d+$/.test(v.trim()) && Number(v) >= 10 && Number(v) <= 32 && Math.round(Number(v)) !== Number(v)) {
        return {...s, value: String(Math.round(Number(v))), note: `text-size ${v.trim()} is saved as ${String(Math.round(Number(v)))}: the type scale is built in whole pixels`};
      }
      if (!TEXT_SIZE_RUNGS.some(([n]) => n === v) && !(/^\d+(\.\d+)?$/.test(v.trim()) && Number(v) >= 10 && Number(v) <= 32)) {
        const lower = v.trim().toLowerCase();
        const exact = TEXT_SIZE_RUNGS.find(([n]) => n === lower)?.[0];
        const near = exact ? [exact] : closestOfLocal(lower, TEXT_SIZE_RUNGS.map(([n]) => n));
        let suggestions;
        if (near.length) {
          suggestions = [...near.map(x => ({name: `${P} set ${slug} text-size ${x}`, reason: 'do this instead'})), ...near.map(x => ({name: x, reason: 'did you mean'}))];
        } else {
          // A size read any other way (a unit, a bare number out of range):
          // the size clamped to the range, else how text-size.
          const num = /^\d+(\.\d+)?(px)?$/i.test(v.trim()) ? Number.parseFloat(v) : null;
          if (num != null && Number.isFinite(num)) {
            const clamped = num < 10 ? 10 : num > 32 ? 32 : null;
            suggestions = clamped != null && /^\d+(\.\d+)?$/.test(v.trim())
              ? [{name: `${P} set ${slug} text-size ${clamped}`, reason: 'do this instead'}]
              : [{name: howLine('text-size'), reason: 'do this instead'}];
            if (num != null && /px$/i.test(v.trim()) && clamped != null) suggestions = [{name: `${P} set ${slug} text-size ${clamped}`, reason: 'do this instead'}];
          } else {
            suggestions = [{name: howLine('text-size'), reason: 'do this instead'}];
          }
        }
        badValue(`text-size takes ${DIALS['text-size'].values} (a number is the body size in pixels, 10 to 32), not "${String(value ?? v).trim()}".`, suggestions);
      }
      if (!TEXT_SIZE_RUNGS.some(([n]) => n === v)) return {...s, value: String(Number(v.trim()))};
      return {...s, value: v};
    }
    if (dial === 'headings') {
      if (!/^(more|less)$/.test(v)) {
        const MORE = {lighter: 'light', thinner: 'light', bolder: 'bold', heavier: 'heavy', wider: 'wide', looser: 'wide'};
        const known = w => HEADING_WEIGHTS[w] !== undefined || HEADING_TRACKING[w] !== undefined;
        const headingWords = [...Object.keys(HEADING_WEIGHTS), ...Object.keys(HEADING_TRACKING)];
        const typed = v.trim().toLowerCase().split(/[\s,]+/).filter(w => w && w !== 'and' && w !== '&').map(w => MORE[w] ?? w);
        const words = typed.length > 1
          ? typed.map(w => {
            if (known(w)) return w;
            const hits = headingWords.filter(x => nearest(w, [x]).length);
            return hits.length === 1 ? hits[0] : w;
          })
          : typed;
        if ((words.length > 1 || MORE[v.trim().toLowerCase()]) && words.every(known)) {
          badValue(
            words.length > 1
              ? `"${v}" is ${words.length} headings values; headings takes one at a time (a weight and a tracking are two settings).`
              : `"${v}" is the weight ${words[0]}.`,
            words.map((w, i) => i === 0
              ? {name: `${P} set ${slug} headings ${w}`, reason: 'do this instead'}
              : {name: `${P} set ${slug} headings ${w}`, reason: 'then this: headings takes one value at a time'}),
          );
        }
        if (!headingWords.includes(v)) {
          const lower = v.trim().toLowerCase();
          const near = headingWords.includes(lower) ? [lower] : closestOfLocal(lower, headingWords);
          badValue(`headings takes ${DIALS.headings.values}, not "${v}".`, [
            ...(near.length ? near.map(x => ({name: `${P} set ${slug} headings ${x}`, reason: 'do this instead'})) : [{name: howLine('headings'), reason: 'do this instead'}]),
            ...(near.length ? near.map(x => ({name: x, reason: 'did you mean'})) : []),
          ]);
        }
        return {...s, value: v, axis: HEADING_TRACKING[v] !== undefined ? 'tracking' : undefined};
      }
    }
    if (dial === 'vibrancy') {
      // The whole theme only, and only once the theme sets a color.
      const setsColor = (data.settings ?? []).some(x => PALETTE_DIALS.includes(x.thing));
      if (!setsColor) {
        badValue('vibrancy sets how saturated the generated colors are, and this theme sets no color yet. Set one first.', [
          {name: `${HOW} accent`, reason: 'do this instead'},
        ], 'ERR_THEME_NO_EFFECT');
      }
      if (!step && !(/^\d{1,3}$/.test(v) && Number(v) <= 100)) {
        badValue(`vibrancy takes ${DIALS.vibrancy.values}, not "${v}".`, [
          {name: howLine('vibrancy'), reason: 'do this instead'},
        ]);
      }
      if (step) {
        const whole = [...(data.settings ?? [])].reverse().find(x => x.thing === 'vibrancy');
        const current = whole ? Number(whole.value) : 50;
        const next = v === 'more' ? Math.min(100, current + 10) : Math.max(0, current - 10);
        if (next === current) {
          badValue(`vibrancy is already at ${current}, so ${v} has nowhere to go.`, [
            {name: setL('vibrancy', v === 'more' ? 'less' : 'more', s), reason: 'do this instead'},
          ], 'ERR_THEME_NO_EFFECT');
        }
        return {...s, value: String(next)};
      }
      return {...s, value: v};
    }
    if (PALETTE_DIALS.includes(dial)) {
      if (step) {
        badValue(`${dial} takes a color, not a step.`, [
          {name: `${P} set ${slug} ${dial} ${q('#7c3aed')}`, reason: 'do this instead'},
        ]);
      }
      if (!readColor(v) && !editorFixedOpaqueColor(v)) {
        // What the value most likely meant: quotes, a trailing ; or
        // !important away, a bare hex with its #.
        const cleaned = (pastedDeclarationOracle(v)?.value || v)
          .replace(/^var\(\s*--[a-z0-9-]+\s*,\s*(.+)\)$/i, '$1')
          .replace(/^(["'])(.*)\1$/, '$2')
          .replace(/\s*!important\s*$/i, '')
          .replace(/;+\s*$/, '')
          .trim()
          .replace(/^0x([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i, '#$1')
          .replace(/^([0-9a-f]{3}|[0-9a-f]{6})$/i, '#$1');
        const meantColor = readColor(cleaned) ? cleaned : null;
        badValue(`"${v}" is not a CSS color. Give a hex, a color name, or an rgb(), hsl(), hwb(), lab(), lch(), oklab(), oklch() or color() color.`, [
          {name: `${P} set ${slug} ${dial} ${q(meantColor ?? '#7c3aed')}`, reason: 'do this instead'},
        ]);
      }
      return {...s, value: v};
    }
    if (dial === 'font') {
      // A font is open-world: any family name or stack is taken as typed;
      // the preset normalization (Inter -> inter) is dialWordOf's, applied
      // before this check. The font list judgment (a weight, a size, a
      // quoted generic) stays in the compile's font arm.
      return {...s, value: v};
    }
    if (dial === 'base' || dial === 'mode') {
      // base and mode are the theme's own fields; the set path reads them
      // before this check.
      return {...s, value: v};
    }
    return {...s, value: v};
  }

  // ---------------------------------------------------------------------
  // A token: its type judges the value (the compile's own readers, shared
  // with the saved-row path).
  if (isToken) {
    const colorTok = /^(?:--color-|--syntax-)|^--focus-outline-color$/.test(t) || /^--(?:link-hover-color|selectable-card-ring-color|spinner-(?:track-)?color)$/.test(t);
    if (colorTok) {
      const problem = editorColorValueProblem(t, v, {token: true});
      if (problem) {
        badValue(problem.replace(/\.$/, '') + '.', [
          {name: `${HOW} ${q(t)}`, reason: 'do this instead'},
        ]);
      }
    } else {
      const problem = editorValueProblem('token', t, v, {});
      if (problem) {
        badValue(problem.replace(/\.$/, '') + '.', [
          {name: `${HOW} ${q(t)}`, reason: 'do this instead'},
        ]);
      }
    }
    return {...s, value: v};
  }

  // A part property: the grammar judges the value, as the compile reads it.
  if (isProperty) {
    const colorProp = /^(color|background-color|border(-(top|right|bottom|left|block|inline))?-color|outline-color|fill|stroke|caret-color|text-decoration-color)$/.test(t.toLowerCase());
    const problem = colorProp
      ? editorColorValueProblem(t, v, {})
      : editorValueProblem('property', t, v, {});
    if (problem) {
      badValue(problem.replace(/\.$/, '') + '.', [
        {name: howLine(q(t)), reason: 'do this instead'},
      ]);
    }
    return {...s, value: v};
  }
  return {...s, value: v};
}

/**
 * The typed-input check, including the scope verdict checkSetting runs
 * before anything is written. The raw --state text is judged here because
 * upstream preserves it in the one-at-a-time refusal; the returned row
 * carries the canonical spelling that accepted input saves. Stored settings
 * never pass through this wrapper: their loader canonicalizes first.
 */
export function editorCheckTypedSetting(thing, value, env = {}) {
  const checked = editorCheckTypedSettingValue(thing, value, env);
  if (typeof env.state !== 'string' || !env.state || typeof env.on !== 'string' || !env.on) return checked;
  const slug = env.slug ?? 'probe';
  const row = {
    ...checked,
    on: env.on,
    ...(env.when != null ? {when: env.when} : {}),
    state: env.state,
    ...(env.mode != null ? {mode: env.mode} : {}),
    ...(env.only ? {only: true} : {}),
  };
  const prefix = `themes/${slug}/${slug}.settings.json: settings[0]: `;
  const problem = Object.assign(
    message => new ThemeEditorError(`${prefix}${message}`, [], E.ERR_THEME_BAD_VALUE),
    {row},
  );
  try {
    const state = editorTypedStateScope(row, 'settings[0]', problem);
    return state ? {...checked, state} : checked;
  } catch (error) {
    if (error instanceof ThemeEditorError && error.message.startsWith(prefix)) {
      error.message = `${error.message.slice(prefix.length).replace(/^settings\[0\]: /, '')} Nothing was changed.`;
      error.code = error.refusal?.code ?? error.code;
      if (!error.suggestions?.length && error.refusal?.suggestions?.length) error.suggestions = error.refusal.suggestions;
    }
    throw error;
  }
}

// Astryx 0.7.17 STATE_WORDS / DEVICE_WORDS: the labels a value may carry
// that name a state or a kind of screen, never a value.
const STATE_WORDS = ['hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled', 'pressed', 'selected', 'highlighted', 'checked', 'open', 'expanded', 'visited'];
const DEVICE_WORDS = ['phone', 'phones', 'mobile', 'tablet', 'tablets', 'desktop', 'laptop', 'ipad', 'iphone', 'android', 'ios', 'touch', 'small-screen', 'small-screens', 'large-screen', 'large-screens', 'print'];

/** Astryx 0.7.17 modeNear, exact half: a word that names one mode. */
function modeNearLocal(word) {
  const w = String(word ?? '').trim().toLowerCase().replace(/[\s_]+/g, '-');
  const exact = /^(?:(light|dark)(?:-?only|-?mode)?|mode-?(light|dark))$/.exec(w);
  if (exact) return exact[1] ?? exact[2];
  if (w === 'day' || w === 'daytime') return 'light';
  if (w === 'night' || w === 'nighttime') return 'dark';
  return null;
}

/** Astryx 0.7.17 otherSettingLabel: a value labeled with another setting's name. */
function otherSettingLabelLocal(thing, value) {
  const m = /^\s*["']?([a-z][a-z0-9_-]*|--[a-z0-9-]+)["']?\s*[:=]\s*["']?(.+?)["']?\s*;?\s*$/i.exec(String(value));
  if (!m) return null;
  const label = m[1].replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/_/g, '-').toLowerCase();
  if (label === String(thing).trim().toLowerCase()) return null;
  if (!isDial(label) && !label.startsWith('--')) return null;
  return {thing: label, value: m[2]};
}

/**
 * The typed-input reading of one setting before any verdict, as Astryx
 * 0.7.17 checkSetting reads typed input (never a saved row): the one entry
 * reader (normalizeEntry), a light-dark() written with another separator,
 * two bare colors read as a light-dark() pair (a part's color property
 * takes them as the pair; a color token or a color dial refuses them with
 * the pair or one half offered), the label readings (an own label is the
 * value after it; a mode, state, device, part or unknown word is refused
 * as what it is), and a value labeled with another setting's name.
 * Returns {thing, value, dropped, scope} with the value as read, or
 * {refusal: {line, repair}} with the oracle first line and the repair its
 * first suggestion carries, when one is offered.
 * `env` carries what the readings need of the theme: `themeMode` (both,
 * light-only or dark-only), `parts` (the part names the editor knows).
 */
export function editorTypedInputReading(thing, value, env = {}) {
  const themeMode = env.themeMode ?? 'both';
  const censusInput = env.censusInput ?? editorPropertyChecksInput();
  const parts = env.parts ?? censusPartNames(censusInput);
  const on = env.on ?? null;
  const scopeMode = env.mode ?? null;
  const entry = normalizeEntry(thing, value);
  let t = entry.thing;
  let v = entry.value;
  if (typeof v !== 'string') return {thing: t, value: v, dropped: entry.dropped ?? null, scope: entry.scope ?? null};
  // A light-dark() written with another separator: the pair meant, with a comma.
  const near = /^\s*light-dark\(\s*([^,;/()]+?)\s*(?:\s\/\s|\/|;)\s*([^,;/()]+?)\s*\)\s*$/i.exec(v);
  if (near) {
    return {refusal: {
      line: `"${v}" separates its two colors with something other than a comma; light-dark() takes "light-dark(light, dark)".`,
      repair: `light-dark(${near[1]}, ${near[2]})`,
    }};
  }
  const isToken = String(t).startsWith('--');
  const colorTokenHere = isToken && /^(?:--color-|--syntax-)|^--focus-outline-color$/.test(t);
  const partProperty = Boolean(on) && !isDial(String(t).trim().toLowerCase()) && !isToken;
  const colorPropHere = partProperty && COLOR_PROPERTY.test(String(t).trim().toLowerCase());
  const only = themeMode === 'light-only' ? 'light' : themeMode === 'dark-only' ? 'dark' : null;
  // Two bare colors on a part's color property: the light-dark() pair.
  if (colorPropHere && !scopeMode) {
    const pair = editorColorPair(v);
    if (pair && isColorValue(pair.light) && isColorValue(pair.dark)) {
      if (only) {
        return {refusal: {
          line: `"${v}" is a light and a dark color; this theme is ${only} only, so it shows the ${only} one.`,
          repair: pair[only],
        }};
      }
      v = `light-dark(${pair.light}, ${pair.dark})`;
    }
  }
  // Two bare colors on a color dial or a color token: refused, never one
  // of them for both.
  if ((PALETTE_DIALS.includes(t) || colorTokenHere) && typeof v === 'string') {
    const pair = editorColorPair(v);
    if (pair && isColorValue(pair.light) && isColorValue(pair.dark)) {
      if (only) {
        return {refusal: {
          line: `"${v}" is a light and a dark color; this theme is ${only} only, so it shows the ${only} one.`,
          repair: pair[only],
        }};
      }
      const canonical = `light-dark(${pair.light}, ${pair.dark})`;
      return {refusal: PALETTE_DIALS.includes(t)
        ? {line: `"${v}" is a light and a dark color; ${t} takes one color and makes both modes from it.`, repair: pair.light}
        : {line: `"${v}" is a light and a dark color; ${t} takes them as light-dark(), or one --mode at a time.`, repair: canonical}};
    }
  }
  // The label readings: never on a content string, whose text is its own.
  if (!/content/.test(t) && (isToken || partProperty || isDial(String(t).trim().toLowerCase()))) {
    const label = editorValueLabel(v);
    // A value labeled with another CSS property's name is that property's,
    // never this setting's (Astryx 0.7.17 checkSetting, before every other
    // label reading). A property the setting itself sets — a property that
    // reads the token in the census, a property a dial sets, a color
    // property on a color token — is the setting's own and is not refused.
    // A font family's value is its text as written: the fixed editor reads
    // a pasted label on font-family as part of the family list it judges
    // (direct oracle probe: `font-family` + `width: 4px` --on card is the
    // font-list verdict, never the another-property refusal accent-color
    // gives the same input).
    const fontFamilyProperty = partProperty && (t === 'font-family' || t === 'font');
    if (
      label &&
      label.word !== t &&
      !fontFamilyProperty &&
      !editorLabelOwned(t, label.word, partProperty, censusInput) &&
      editorCssProperties().has(label.word) &&
      label.rest.trim()
    ) {
      return {refusal: {
        line: `"${v}" is labeled ${label.word}, another property than ${t}; nothing is set from it.`,
        repair: null,
      }};
    }
    if (label && !editorLabelOwned(t, label.word, partProperty, censusInput) && !editorCssProperties().has(label.word) && label.word !== t) {
      const rest = label.rest;
      // A variant named after the value.
      if ('when' in label && label.when) {
        return {refusal: {
          line: `"${v}" names a variant after the value; a value for one variant is given with --on <part> --when ${label.when}.`,
          repair: null,
        }};
      }
      const mode = modeNearLocal(label.word);
      const colorful = PALETTE_DIALS.includes(t) || colorTokenHere ||
        (partProperty && /color|^background$|^fill$|^stroke$|shadow/.test(t));
      if (mode && only) {
        if (mode === only) {
          v = rest;
          return {thing: t, value: v, dropped: entry.dropped ?? null, scope: entry.scope ?? null};
        }
        return {refusal: {
          line: `"${label.word}" in "${v}" names the ${mode} mode, which this ${only}-only theme does not show.`,
          repair: null,
        }};
      }
      if (mode && PALETTE_DIALS.includes(t)) {
        return {refusal: {
          line: `"${label.word}" in "${v}" names the ${mode} mode; ${t} makes both modes from one color.`,
          repair: rest,
        }};
      }
      if (mode) {
        return {refusal: colorful
          ? {line: `"${label.word}" in "${v}" names the ${mode} mode; a value for one mode is given with --mode ${mode}.`, repair: rest}
          : {line: `"${label.word}" in "${v}" names the ${mode} mode, and ${t} is the same in light and dark.`, repair: rest}};
      }
      if (STATE_WORDS.includes(label.word)) {
        return {refusal: {
          line: on
            ? `"${label.word}" in "${v}" is a state; a value for it is given with --state ${label.word}.`
            : `"${label.word}" in "${v}" is a state; a state is set on a part, with --on <part> --state ${label.word}.`,
          repair: on ? rest : null,
        }};
      }
      if (DEVICE_WORDS.includes(label.word)) {
        return {refusal: {
          line: `"${label.word}" in "${v}" names a kind of screen; the editor sets ${t} for every screen, not for one kind.`,
          repair: rest,
        }};
      }
      const onPart = /^on-([a-z][a-z0-9-]*)$/.exec(label.word)?.[1];
      if (onPart && parts.includes(onPart)) {
        return {refusal: {
          line: `"${v}" names the part ${onPart}; a value for one part is given with --on ${onPart}.`,
          repair: rest,
        }};
      }
      if (parts.includes(label.word)) {
        return {refusal: {
          line: `"${label.word}" in "${v}" is a part; a value for one part is given with --on ${label.word}.`,
          repair: rest,
        }};
      }
      // A Google Fonts family spec (`Inter:wght@400;600`): the family
      // before the colon.
      const familyToken = String(t).startsWith('--font-family');
      if ((t === 'font' || familyToken || t === 'font-family') && /^(ital,)?wght@|^ital@/i.test(rest)) {
        const family = String(v).split(':')[0].replace(/\+/g, ' ').trim();
        return {refusal: {
          line: `"${v}" is a Google Fonts family spec; ${t} takes the family (${family}). A weight is set with font-weight or a --font-weight-* token.`,
          repair: family,
        }};
      }
      // A family's own words may hold a colon; only the words above are
      // read there. A label that names another setting is that setting's
      // arm below, never this refusal (Astryx 0.7.17 checkSetting).
      if (!familyToken && !otherSettingLabelLocal(t, v)) {
        return {refusal: {
          line: `"${label.word}" in "${v}" is not a name the editor reads for ${t}; give the value alone.`,
          repair: null,
        }};
      }
    }
    // The setting's own name before its value is the value. Only the strict
    // own label strips here; a property the census shows the setting sets is
    // not refused above, but stays in the value for the type verdict
    // (Astryx 0.7.17 checkSetting: ownLabel, not labelOwned).
    if (label && editorOwnLabel(t, label.word) &&
        (label.word !== 'font' || !/\d/.test(label.rest)) &&
        label.rest.replace(/\s*!important|;+\s*$/, '').trim()) {
      v = label.rest;
    }
  }
  // A value labeled with another setting's name is that setting's, never
  // this one's.
  if (!/content/.test(t) && (isToken || partProperty || isDial(String(t).trim().toLowerCase()))) {
    const other = otherSettingLabelLocal(t, v);
    if (other && !editorCssProperties().has(other.thing)) {
      return {refusal: {
        line: `"${v}" is labeled ${other.thing}, another setting than ${t}; nothing is set from it.`,
        repair: null,
      }};
    }
  }
  // A pasted declaration on a dial is the value its property holds
  // (Astryx 0.7.17 checkSetting); font is read by its own pasted reading.
  if (isDial(String(t).trim().toLowerCase()) && t !== 'font') {
    const declared = pastedDeclarationOracle(v)?.value;
    if (declared) v = declared;
  }
  return {thing: t, value: v, dropped: entry.dropped ?? null, scope: entry.scope ?? null};
}

/** A mode typed as set reads it: `light` is light-only, `dark` is dark-only (Astryx 0.7.17). */
function modeDialValue(v) {
  const w = String(v ?? '').trim().toLowerCase().replace(/[\s_]+/g, '-');
  if (MODES.includes(w)) return w;
  const m = /^(?:(light|dark)(?:-?only|-?mode)?|mode-?(light|dark))$/.exec(w);
  return m ? `${m[1] ?? m[2]}-only` : null;
}

/**
 * A color property of a part takes two bare colors as its light-dark()
 * pair (Astryx 0.7.17 checkSetting's typed reading — never the compile's,
 * which reads saved rows as they are).
 */
const COLOR_PROPERTY = /^(color|background|(background|border|outline|text-decoration|caret|accent|fill|stroke)(-[a-z]+)?-color)$/;

/**
 * The words of a `set` for a row (Astryx 0.7.17 setArgs): thing, value,
 * then the scope flags.
 */
function setArgs(x, value) {
  return [
    quoteCommandArgument(String(x.thing)),
    ...(value != null && value !== '' ? [quoteCommandArgument(String(value))] : []),
    ...scopeFlags(x),
  ].join(' ');
}

/** The set line for a row, as suggestions and notes print it. */
function setLine(slug, x, value) {
  return `${P} set ${slug} ${setArgs(x, value ?? x.value)}`;
}

// ---------------------------------------------------------------------------
// A pasted object or several lines in the thing (Astryx 0.7.17 change's
// objectText and pastedLines arms): entries in braces `{"corners": "pill"}`,
// entries without braces `"corners": "pill", "accent": "red"`, a saved-form
// object `{"thing": ..., "value": ...}`, a JSON list of saved rows, and
// several settings pasted one a line. One setting in the paste is set; two
// or more are refused with the line that sets each, since set changes one
// at a time.

/** Parse one pasted entry `"thing": value` or `thing: value`; null when it is not one. */
function pastedEntry(text) {
  const m = /^\s*["']?([a-zA-Z][\w-]*|--[\w-]+)["']?\s*:\s*([\s\S]*?)\s*;?\s*$/.exec(String(text).trim());
  if (!m || m[2] === '') return null;
  const raw = m[2].trim().replace(/,$/, '').trim();
  const value = raw.replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
  return {thing: m[1], value};
}

/** The entries a braced-or-bare object paste holds, or null when it is not one. */
function objectEntries(text) {
  const t = String(text).trim();
  let body = null;
  if (/^\{[\s\S]*\}$/.test(t)) body = t.slice(1, -1);
  else if (/^\s*(["'])[^"']+\1\s*:[\s\S]*,/.test(t)) body = t;
  else if (/^\s*[\w-]+\s*:[\s\S]*,/.test(t) && !/\n/.test(t)) body = t;
  if (body == null) return undefined;
  if (!body.trim()) return [];
  const parts = [];
  let depth = 0;
  let quote = null;
  let start = 0;
  for (let i = 0; i < body.length; i += 1) {
    const c = body[i];
    if (quote) {
      if (c === quote) quote = null;
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '{' || c === '[' || c === '(') depth += 1;
    else if (c === '}' || c === ']' || c === ')') depth -= 1;
    else if (c === ',' && depth === 0) {
      parts.push(body.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(body.slice(start));
  const entries = parts.map(p => pastedEntry(p));
  if (entries.some(e => !e)) return undefined;
  return entries;
}

/** The entries a multi-line paste holds: every line a declaration, or null. */
function pastedLineEntries(text) {
  const lines = String(text).split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length < 2) return null;
  if (!lines.every(l => /[:=]|->|→/.test(l))) return null;
  const entries = lines.map(l => {
    const m = /^\s*["']?([a-zA-Z][\w-]*|--[\w-]+)["']?\s*(?::|=|->|→)\s*([\s\S]*?)\s*;?\s*$/.exec(l);
    if (!m || !m[2].trim()) return null;
    const value = m[2].trim().replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
    return {thing: m[1], value};
  });
  return entries.some(e => !e) ? null : entries;
}

/** The saved form one entry takes in the settings file: {thing, value, source, on?...}. */
function savedEntryForm(text) {
  const t = String(text).trim();
  if (!/^\{[\s\S]*\}$/.test(t)) return null;
  try {
    const o = JSON.parse(t);
    if (o && typeof o === 'object' && !Array.isArray(o) && typeof o.thing === 'string' && o.value != null) return o;
  } catch { /* not JSON */ }
  return null;
}

/** A JSON list of saved rows, or null. */
function savedEntryList(text) {
  const t = String(text).trim();
  if (!/^\[[\s\S]*\]$/.test(t)) return null;
  try {
    const a = JSON.parse(t);
    if (Array.isArray(a) && a.length && a.every(o => o && typeof o === 'object' && typeof o.thing === 'string')) return a;
    if (Array.isArray(a) && !a.length) return [];
  } catch { /* not JSON */ }
  return null;
}

/** The scope flags of a saved-form entry, as `set` prints them. */
function scopeTextOf(entry) {
  return ['on', 'when', 'state', 'mode'].filter(k => entry[k] != null).map(k => ` --${k} ${quoteCommandArgument(String(entry[k]))}`).join('') + (entry.only ? ' --only' : '');
}

/**
 * Read a pasted object, list or several lines before anything else (Astryx
 * 0.7.17 change). Returns {thing, value, scope} for a single-entry paste,
 * or throws the oracle's refusal.
 */
function objectTextReading(slug, text) {
  const t = String(text ?? '').trim();
  if (!t) return null;
  // A JSON list of saved rows.
  const list = savedEntryList(t);
  if (list && list.length > 1) {
    throw new ThemeEditorError(
      `This holds ${list.length} settings in the form the settings file saves them; set changes one at a time. Nothing was changed.`,
      list.map(o => ({name: `${P} set ${slug} ${quoteCommandArgument(o.thing)} ${quoteCommandArgument(String(o.value))}${scopeTextOf(o)}`, reason: 'do this instead'})),
      E.ERR_INVALID_ARGUMENT,
    );
  }
  if (list && list.length === 1) {
    const o = list[0];
    throw new ThemeEditorError(
      'This is one setting in the form the settings file saves it; set takes its thing and value, with its scope as flags. Nothing was changed.',
      [{name: `${P} set ${slug} ${quoteCommandArgument(o.thing)} ${quoteCommandArgument(String(o.value))}${scopeTextOf(o)}`, reason: 'do this instead'}],
      E.ERR_INVALID_ARGUMENT,
    );
  }
  // The saved form of one entry.
  const saved = savedEntryForm(t);
  if (saved) {
    throw new ThemeEditorError(
      'This is one setting in the form the settings file saves it; set takes its thing and value, with its scope as flags. Nothing was changed.',
      [{name: `${P} set ${slug} ${quoteCommandArgument(saved.thing)} ${quoteCommandArgument(String(saved.value))}${scopeTextOf(saved)}`, reason: 'do this instead'}],
      E.ERR_INVALID_ARGUMENT,
    );
  }
  // Entries in braces or bare, with the scope keys read out of a single one.
  const entries = objectEntries(t);
  if (entries && entries.length > 1) {
    throw new ThemeEditorError(
      `This holds ${entries.length} settings; set changes one at a time. Nothing was changed.`,
      entries.map(e => ({name: `${P} set ${slug} ${quoteCommandArgument(e.thing)} ${quoteCommandArgument(e.value)}`, reason: 'do this instead'})),
      E.ERR_INVALID_ARGUMENT,
    );
  }
  if (entries && entries.length === 1) {
    return {thing: entries[0].thing, value: entries[0].value};
  }
  if (entries && entries.length === 0) {
    throw new ThemeEditorError(
      'The pasted object holds no setting: name the thing to change. Nothing was changed.',
      [
        {name: `${HOW} --list dials`, reason: 'do this instead'},
        {name: `${P} set --help`, reason: 'do this instead'},
      ],
      E.ERR_MISSING_ARGUMENT,
    );
  }
  // Several settings pasted one a line.
  const lines = pastedLineEntries(t);
  if (lines && lines.length) {
    if (lines.length > 6) {
      throw new ThemeEditorError(
        `This holds ${lines.length} settings, one a line; set changes one at a time. Nothing was changed.`,
        lines.slice(0, 6).map(e => ({name: `${P} set ${slug} ${quoteCommandArgument(e.thing)} ${quoteCommandArgument(e.value)}`, reason: 'do this instead'})),
        E.ERR_INVALID_ARGUMENT,
      );
    }
    throw new ThemeEditorError(
      `This holds ${lines.length} settings, one a line; set changes one at a time. Nothing was changed.`,
      lines.map(e => ({name: `${P} set ${slug} ${quoteCommandArgument(e.thing)} ${quoteCommandArgument(e.value)}`, reason: 'do this instead'})),
      E.ERR_INVALID_ARGUMENT,
    );
  }
  return null;
}

// ---------------------------------------------------------------------------
// The error-enrichment chain of the editor's `set` (Astryx 0.7.17
// themeEditSet): a thrown refusal is read against the words as typed, and a
// better reading of them — the theme typed where the value goes, the thing
// and its value swapped, the theme left out — leads the suggestions.

/** The editor themes in the app (slugs), for the left-out and order arms. */
function editorThemeSlugs(cwd) {
  try {
    return editedThemes(cwd).map(t => t.slug ?? t).filter(Boolean);
  } catch {
    return [];
  }
}

/**
 * Vet a candidate `set` line before it is offered (Astryx 0.7.17
 * followChangeLine/workingLines): the line is read back through the typed
 * check in memory — never written — and only a line that passes is offered.
 */
function vetSetLine(cwd, line) {
  const slugs = editorThemeSlugs(cwd);
  const slug = slugs[0] ?? line.split(/\s+/)[2] ?? '';
  const read = readSetLine(line, slug);
  if (!read) return false;
  try {
    let data = {settings: []};
    let mode = 'both';
    try {
      const loaded = loadTheme(cwd, slug);
      data = loaded.data;
      mode = loaded.data.mode ?? 'both';
    } catch { /* no theme: the typed check runs on an empty one */ }
    const reading = editorTypedInputReading(read.thing, read.value, {
      themeMode: mode,
      on: read.flags.on ?? null,
      mode: read.flags.mode ?? null,
    });
    if (reading.refusal) return false;
    const canonical = propertySpelling(reading.thing) ?? reading.thing;
    const dial = isDial(String(reading.thing).trim().toLowerCase()) ? String(reading.thing).trim().toLowerCase() : null;
    const thing = dial ?? (String(reading.thing).startsWith('--') ? String(reading.thing).toLowerCase() : canonical);
    editorCheckTypedSetting(thing, reading.value, {
      slug,
      data,
      on: read.flags.on,
      when: read.flags.when,
      state: read.flags.state,
      mode: read.flags.mode,
      only: read.flags.only,
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * carryTyped (Astryx 0.7.17): every suggested set line is read against what
 * was typed — a repair may stand for the typed value only as an exact
 * reading of it. Lines that fail drop out; when nothing runnable is left,
 * `how <thing>` is the fallback.
 */
function carryTypedLocal(error, slug, thing, value, cwd) {
  if (!error?.suggestions?.length || typeof thing !== 'string' || typeof value !== 'string' || !value.trim()) return error;
  const kept = [];
  let dropped = false;
  for (const s of error.suggestions) {
    const read = readSetLine(s.name ?? '', slug);
    if (!read) {
      kept.push(s);
      continue;
    }
    if (read.value === '' || read.value === value) {
      kept.push(s);
      continue;
    }
    // The gate: the offered value must read as what was typed.
    if (readsEditorTyped({offered: read.value, typed: value, thing: read.thing}) && vetSetLine(cwd, s.name)) {
      kept.push(s);
    } else {
      dropped = true;
    }
  }
  if (!dropped) return error;
  // A did-you-mean whose line dropped is dropped too.
  error.suggestions = kept.filter(s => !(s.reason === 'did you mean' && !kept.some(k => k.name !== s.name && typeof k.name === 'string' && k.name.endsWith(` ${s.name}`))));
  return error;
}

/** swappedThingValue (Astryx 0.7.17): the setting typed where its value goes. */
function swappedThingValueLocal(error, slug, thing, value, options, cwd) {
  if (!(error instanceof ThemeEditorError) || typeof thing !== 'string' || typeof value !== 'string') return null;
  if (![E.ERR_THEME_BAD_VALUE, 'ERR_THEME_UNKNOWN_THING'].includes(error.code)) return null;
  const v = String(value).trim().toLowerCase();
  const valueNamesSetting = isDial(v) || String(value).trim().startsWith('--') || propertySpelling(value);
  if (!valueNamesSetting) return null;
  // The swapped line: value as the thing, thing as its value. It is offered
  // only when it really passes (Astryx 0.7.17 maybeSwapped).
  const swapped = `${P} set ${slug} ${quoteCommandArgument(String(value).trim())} ${quoteCommandArgument(String(thing).trim())}${scopeFlags(options).length ? ` ${scopeFlags(options).join(' ')}` : ''}`;
  if (!vetSetLine(cwd, swapped)) return null;
  error.suggestions = [
    {name: swapped, reason: `do this instead: ${String(value).trim()} is the setting and ${String(thing).trim()} its value`},
    ...(error.suggestions ?? []).filter(s => s.name !== swapped),
  ];
  return error;
}

/** swappedOrder (Astryx 0.7.17): the theme typed after the setting. */
function swappedOrderLocal(error, words, options, cwd) {
  if (!(error instanceof ThemeEditorError)) return null;
  if (!['ERR_UNKNOWN_THEME', E.ERR_INVALID_ARGUMENT].includes(error.code)) return null;
  const [theme, thing, value] = words;
  const slugs = editorThemeSlugs(cwd);
  // The theme word is one of the later words: reordered, theme first.
  const later = [value, thing].filter(x => typeof x === 'string' && slugs.includes(x));
  if (!later.length) return null;
  const slug = later[0];
  const rest = [theme, thing, value].filter(x => x !== slug);
  const reordered = `${P} set ${slug} ${rest.filter(Boolean).map(x => quoteCommandArgument(String(x))).join(' ')}${scopeFlags(options).length ? ` ${scopeFlags(options).join(' ')}` : ''}`;
  error.suggestions = [
    {name: reordered, reason: `do this instead: ${slug} is the theme, so it comes first`},
    ...(error.suggestions ?? []).filter(s => s.name !== reordered && s.reason !== 'did you mean'),
  ];
  return error;
}

/** themeLeftOut (Astryx 0.7.17): the theme word names a setting, or no such theme, with one editor theme in the app. */
function themeLeftOutLocal(error, words, options, cwd) {
  if (!(error instanceof ThemeEditorError)) return null;
  if (error.code !== 'ERR_UNKNOWN_THEME') return null;
  const [theme, thing, value] = words;
  const slugs = editorThemeSlugs(cwd);
  if (slugs.length !== 1) return null;
  const slug = slugs[0];
  if ([theme, thing, value].some(x => x === slug)) return null;
  const line = `${P} set ${slug} ${[theme, thing, value].filter(x => typeof x === 'string' && x.trim()).map(x => quoteCommandArgument(String(x).trim())).join(' ')}${scopeFlags(options).length ? ` ${scopeFlags(options).join(' ')}` : ''}`;
  if (!vetSetLine(cwd, line)) return null;
  error.suggestions = [
    {name: line, reason: `do this instead: ${slug} is the theme here`},
    ...(error.suggestions ?? []),
  ];
  return error;
}

/**
 * `syntrofic theme editor set`: change one setting of a theme. Every check
 * comes before anything is written; an accepted change replaces the row of
 * the same scope or adds one, saves an undo step, builds the theme and its
 * app copy again and writes the preview. A refusal passes the enrichment
 * chain (Astryx 0.7.17 themeEditSet): the order, thing-value and left-out
 * readings of the words as typed, then the carryTyped gate.
 */
export async function themeEditSet(theme, thing, value, options = {}) {
  const {cwd = process.cwd()} = options;

  // A pasted object, a JSON list of saved rows, or several settings one a
  // line (Astryx 0.7.17 change's objectText and pastedLines). One entry is
  // set; more are refused with the line that sets each.
  const pastedText = typeof thing === 'string' && /[\n{}[\]]|^\s*["']?[\w-]+["']?\s*:/.test(thing) && (value == null || value === '')
    ? thing
    : null;
  if (pastedText) {
    const read = objectTextReading(theme, pastedText);
    if (read) {
      thing = read.thing;
      value = read.value;
    }
  }

  try {
    return await themeEditSetOnce(theme, thing, value, options);
  } catch (e) {
    if (!(e instanceof ThemeEditorError)) throw e;
    // carryTyped first (Astryx 0.7.17: it gates inside change, before the
    // enrichment chain reads the words): a repair that is no reading of
    // what was typed drops out before the swapped lines lead.
    const gated = carryTypedLocal(e, theme, thing, value, cwd);
    const words = [theme, thing, value];
    const enriched = swappedOrderLocal(gated, words, options, cwd)
      ?? swappedThingValueLocal(gated, theme, thing, value, options, cwd)
      ?? themeLeftOutLocal(gated, words, options, cwd)
      ?? gated;
    // The one guarantee of the chain (Astryx 0.7.17 carryTyped's fallback):
    // a refusal that offers no runnable set line falls back to how <thing>.
    if (
      enriched.code === E.ERR_THEME_BAD_VALUE &&
      typeof thing === 'string' && typeof value === 'string' && value.trim() &&
      !(enriched.suggestions ?? []).some(s => typeof s.name === 'string' && s.name.startsWith(`${P} set `) && !s.name.includes('<'))
    ) {
      const how = `${HOW} ${quoteCommandArgument(String(thing))}`;
      if (!(enriched.suggestions ?? []).some(s => s.name === how)) {
        enriched.suggestions = [...(enriched.suggestions ?? []), {name: how, reason: 'what it takes'}];
      }
    }
    throw enriched;
  }
}

/** The body of `set` after the paste readings (Astryx 0.7.17 changeOnce). */
async function themeEditSetOnce(theme, thing, value, options = {}) {
  const {cwd = process.cwd(), png = false} = options;
  const typedThing = thing;
  const typedValue = value;

  // -----------------------------------------------------------------------
  // Typed input reading (Astryx 0.7.17 change): a flag typed inside the
  // value (`'red --mode dark'`) is lifted out, never set as part of the
  // value.
  if (typeof value === 'string' && /\s--(mode|state|on|when)\b/.test(value)) {
    const lifted = {};
    const bare = value
      .replace(/\s+--(mode|state|on|when)(?:\s*=\s*|\s+)("[^"]*"|'[^']*'|\S+)/g, (_, f, x) => {
        lifted[f] = x.replace(/^(["'])(.*)\1$/, '$2');
        return '';
      })
      .trim();
    if (bare && Object.keys(lifted).length) {
      const opts = {...options, ...lifted};
      const flagText = ['on', 'when', 'state', 'mode']
        .filter(f => opts[f])
        .map(f => ` --${f} ${quoteCommandArgument(String(opts[f]))}`)
        .join('');
      throw new ThemeEditorError(
        `"${value}" holds ${Object.keys(lifted).map(f => `--${f}`).join(' and ')} inside the value; a flag goes outside the quotes. Nothing was changed.`,
        [{name: `${P} set ${theme} ${quoteCommandArgument(String(thing))} ${quoteCommandArgument(bare)}${flagText}${opts.only ? ' --only' : ''}`, reason: 'do this instead'}],
        E.ERR_INVALID_ARGUMENT,
      );
    }
  }

  // A pasted or printed form (`padding: 8px`, `corners = pill`,
  // `accent red -> tomato`), quotes and debris, a second declaration cut:
  // the one typed-input reading, editorTypedReading (Astryx 0.7.17
  // checkSetting): normalizeEntry, the light-dark() separator refusal, the
  // two-bare-colors pair reading, the label readings and a value labeled
  // with another setting's name. Typed input only; a saved row is read as
  // written.
  let dropped;
  if (typeof thing === 'string' && typeof value === 'string' && value.trim() !== '') {
    let themeMode = 'both';
    try {
      themeMode = loadTheme(cwd, theme).data.mode ?? 'both';
    } catch {
      // The theme check below names the real problem.
    }
    const read = editorTypedInputReading(thing, value, {
      themeMode,
      on: options.on ?? null,
      mode: options.mode ?? null,
    });
    if (read.refusal) {
      const {line, repair} = read.refusal;
      const flags = {thing, on: options.on, when: options.when, state: options.state, mode: options.mode, only: options.only};
      throw new ThemeEditorError(
        `${line} Nothing was changed.`,
        repair != null
          ? [{name: setLine(theme, flags, repair), reason: 'do this instead'}]
          : [{name: `${P} how ${theme}`, reason: HOW}],
        E.ERR_THEME_BAD_VALUE,
      );
    }
    thing = read.thing;
    value = read.value;
    dropped = read.dropped;
    if (read.scope) {
      const s = read.scope;
      options = {
        ...options,
        ...(s.on && !options.on ? {on: s.on} : {}),
        ...(s.only && !options.only ? {only: true} : {}),
        ...(s.when && !options.when ? {when: s.when} : {}),
        ...(s.state && !options.state ? {state: s.state} : {}),
        ...(s.mode && !options.mode ? {mode: s.mode} : {}),
      };
    }
  } else if (typeof thing === 'string') {
    const entry = normalizeEntry(thing, value);
    thing = entry.thing;
    value = entry.value;
    dropped = entry.dropped;
    if (entry.scope) {
      const s = entry.scope;
      options = {
        ...options,
        ...(s.on && !options.on ? {on: s.on} : {}),
        ...(s.only && !options.only ? {only: true} : {}),
        ...(s.when && !options.when ? {when: s.when} : {}),
        ...(s.state && !options.state ? {state: s.state} : {}),
        ...(s.mode && !options.mode ? {mode: s.mode} : {}),
      };
    }
  }
  if (value != null && typeof value === 'string') value = value.trim();
  if (value === '') value = undefined;

  // A value never given (Astryx 0.7.17 missingSetValue, as the editor reads
  // it once the declaration forms are read out of the thing): the words as
  // typed, read as far as they go, with the one theme of the app offered
  // first when no word names it.
  if (value == null && typeof thing === 'string' && !/[:=]/.test(thing)) {
    const split = /^\s*(\S+)\s+(.+?)\s*$/.exec(thing);
    if (split) {
      thing = split[1];
      value = split[2];
    }
  }
  if (value == null && typeof thing === 'string' && !/[:=]/.test(thing)) {
    const given = [theme, thing].filter(x => typeof x === 'string' && x.trim()).map(x => String(x).trim());
    const readAs = ['<theme>', '<thing>'].slice(0, given.length).join(' ');
    const suggestions = [];
    const slugs = editorThemeSlugs(cwd);
    if (slugs.length === 1 && !given.includes(slugs[0])) {
      const line = `${P} set ${slugs[0]} ${given.map(x => quoteCommandArgument(x)).join(' ')}`;
      if (vetSetLine(cwd, line)) {
        suggestions.push({name: line, reason: `do this instead: ${slugs[0]} is the theme here`});
      }
    }
    if (!suggestions.length) {
      suggestions.push({name: `${P} set [options] <theme> <thing> [value...]`, reason: 'usage'});
    }
    suggestions.push({name: `${P} set --help`, reason: 'what each argument is'});
    throw new ThemeEditorError(
      `set takes <theme> <thing> <value>, and was given ${given.length} (${given.join(' ')}), read as ${readAs}: <value> is missing.`,
      suggestions,
      E.ERR_MISSING_ARGUMENT,
    );
  }

  // The thing put right: a property typed in other letters or with spaces
  // (`Background-Color`, `background color`) is the property, a token is
  // lowercase, a dial in another style is the dial.
  const asProperty = propertySpelling(String(thing)) ?? null;
  const canonicalThing = String(thing).startsWith('--')
    ? String(thing).toLowerCase()
    : asProperty ?? String(thing);
  const thingIsDial = isDial(String(thing).trim().toLowerCase()) || isDial(canonicalThing);
  const dialName = thingIsDial ? (isDial(String(thing).trim().toLowerCase()) ? String(thing).trim().toLowerCase() : canonicalThing) : null;

  // The typed two-bare-colors reading lives in editorTypedReading above
  // (typed input only; a saved row is read as written).

  return withThemeLock(cwd, theme, async held => {
    const {data} = loadTheme(cwd, theme);
    const slug = theme;
    const scope = {
      ...(options.on != null ? {on: options.on} : {}),
      ...(options.when != null ? {when: options.when} : {}),
      ...(options.state != null ? {state: options.state} : {}),
      ...(options.mode != null ? {mode: options.mode} : {}),
      ...(options.only ? {only: true} : {}),
    };

    // ---------------------------------------------------------------------
    // `base` and `mode` are the theme's own fields, never rows (Astryx
    // 0.7.17 checkSetting's field path).
    if (dialName === 'mode' || canonicalThing === 'mode') {
      if (options.on || options.when || options.state) {
        throw new ThemeEditorError('mode is the whole theme\'s: it takes no --on, --when or --state. Nothing was changed.',
          [{name: `${P} set ${slug} mode ${quoteCommandArgument(String(value ?? ''))}`, reason: 'do this instead'}], E.ERR_INVALID_ARGUMENT);
      }
      const read = modeDialValue(value);
      if (!read) {
        throw new ThemeEditorError(`mode takes both, light-only, or dark-only, not "${value}". Nothing was changed.`,
          MODES.map(m => ({name: `${P} set ${slug} mode ${m}`, reason: 'do this instead'})),
          E.ERR_THEME_BAD_VALUE);
      }
      const was = data.mode ?? 'both';
      data.mode = read;
      const setting = {thing: 'mode', value: read, source: 'dial'};
      return finishSet(cwd, slug, data, setting, was === read ? null : was, {png, held});
    }
    if (dialName === 'base' || canonicalThing === 'base') {
      if (options.on || options.when || options.state) {
        throw new ThemeEditorError('base is the whole theme\'s: it takes no --on, --when or --state. Nothing was changed.',
          [{name: `${P} set ${slug} base ${quoteCommandArgument(String(value ?? ''))}`, reason: 'do this instead'}], E.ERR_INVALID_ARGUMENT);
      }
      const word = String(value ?? '').trim().toLowerCase();
      if (![...LIKE, 'none'].includes(word)) {
        const near = nearest(word, LIKE);
        throw new ThemeEditorError(`base takes ${[...LIKE, 'none'].join('|')}, not "${value}". Nothing was changed.`,
          [
            ...(near.length ? [{name: `${P} set ${slug} base ${near[0]}`, reason: 'do this instead'}, {name: near[0], reason: 'did you mean'}] : []),
            {name: `${P} set ${slug} base neutral`, reason: 'do this instead'},
            {name: `${P} set ${slug} base none`, reason: 'do this instead'},
            {name: `${HOW} base`, reason: 'do this instead'},
          ].filter((x, i, a) => a.findIndex(y => y.name === x.name) === i), E.ERR_THEME_BAD_VALUE);
      }
      const was = data.like ?? 'none';
      if (word === 'none') delete data.like;
      else data.like = word;
      const setting = {thing: 'base', value: word, source: 'dial'};
      return finishSet(cwd, slug, data, setting, was === word ? null : was, {png, held});
    }

    // ---------------------------------------------------------------------
    // A dial, a token or a property row.
    if (value == null) {
      throw new ThemeEditorError(
        `set takes a value for ${canonicalThing}: \`${P} set ${slug} ${quoteCommandArgument(String(typedThing))} <value>\`. Nothing was changed.`,
        [{name: `${HOW} ${quoteCommandArgument(String(canonicalThing))}`, reason: 'what it takes'}],
        E.ERR_MISSING_ARGUMENT,
      );
    }

    // The typed-input check of the value before anything is written (Astryx
    // 0.7.17 checkSetting's dial and scope arms): the dial word in any case
    // is the rung (INTER is inter), a text-size with its unit is the number,
    // a corners size in plain form, a step from what the theme shows now —
    // and a value the setting does not take is refused with the repair the
    // oracle's refusal carries.
    let checked = null;
    if (thingIsDial && dialName && !['base', 'mode'].includes(dialName)) {
      const word = dialWordOfEditor(dialName, String(value));
      if (word) value = word;
      else if (dialName === 'font') {
        // A preset name in any letter case is the preset (Inter is inter);
        // a family list keeps its letters.
        const single = String(value).trim().toLowerCase();
        if (!/[\s,]/.test(String(value).trim()) && fontPresetKeys.includes(single)) value = single;
      }
      if (dialName === 'text-size') {
        const number = dialNumberEditor('text-size', String(value));
        if (number !== value) value = number;
      }
      checked = editorCheckTypedSetting(dialName, value, {
        slug, data,
        on: options.on, when: options.when, state: options.state, mode: options.mode, only: options.only,
      });
      value = checked.value;
    } else if (!thingIsDial) {
      checked = editorCheckTypedSetting(canonicalThing, value, {
        slug, data,
        on: options.on, when: options.when, state: options.state, mode: options.mode, only: options.only,
      });
      value = checked.value;
    }
    if (checked?.state) scope.state = checked.state;
    const source = thingIsDial ? 'dial' : String(canonicalThing).startsWith('--') ? 'token' : 'property';
    const row = {thing: thingIsDial ? dialName : canonicalThing, value, source, ...scope};

    // The row's output-only note (Astryx 0.7.17 checkOne's s.note, one
    // slot): the dial reading's own resave note (corners 0.5rem is saved
    // as 8px), or the census-attribution note of a token setting — what
    // the token feeds on the part, or why an unread one is set as asked.
    // The saved row never carries it, so it is handed to the result apart
    // from the row.
    const note = checked?.note ?? (source === 'token'
      ? editorTokenSetNote(editorPropertyChecksInput(), row, {slug, like: data.like ?? null})
      : null);

    // The row of the same scope is replaced; any other scope keeps its own.
    const key = keyOf(row);
    const index = data.settings.findIndex(x => keyOf(x) === key);
    const was = index >= 0 ? data.settings[index].value : null;
    const before = index >= 0 ? {...data.settings[index]} : null;
    if (index >= 0) data.settings[index] = row;
    else data.settings.push(row);

    return finishSet(cwd, slug, data, row, was, {png, held, dropped, typedThing, typedValue, beforeRow: before, note});
  }, {again: `${P} set ${theme} ${quoteCommandArgument(String(typedThing ?? ''))}${typedValue != null ? ` ${quoteCommandArgument(String(typedValue))}` : ''}${scopeFlags(options).length ? ` ${scopeFlags(options).join(' ')}` : ''}`});
}

/** Whether a bare color half is a color at all (the pair reading never makes an invalid half a pair). */
function isColorValueProblem(half) {
  return !isColorValue(half) && !editorFixedOpaqueColor(half) && !/^var\(/i.test(String(half).trim()) ? 'not a color' : null;
}

// ---------------------------------------------------------------------------
// The compile-comparison note surface (Astryx 0.7.17 changeOnce): the
// already-shows note of an accepted change the accumulated build already
// showed, and the covered-paints notes of a fill that covers the paints
// Core gives a part's variants and states. The comparison reads the
// settings module of the build before the change and of this change's own
// build — each the byte-deterministic serialization of the settings
// compile, as upstream's in-memory compileTheme before/after pair is.
// ---------------------------------------------------------------------------

/** Scan one JSON value starting at `start` in `text` (object or array), respecting strings; returns the exact source slice. */
function scanJsonValue(text, start) {
  const open = text[start];
  const close = open === '{' ? '}' : ']';
  let depth = 0;
  let quote = false;
  for (let i = start; i < text.length; i += 1) {
    const c = text[i];
    if (quote) {
      if (c === '\\') i += 1;
      else if (c === '"') quote = false;
      continue;
    }
    if (c === '"') { quote = true; continue; }
    if (c === open) depth++;
    else if (c === close) {
      depth--;
      if (!depth) return text.slice(start, i + 1);
    }
  }
  return null;
}

/**
 * The compile output a written settings module serializes: its tokens,
 * typography and components objects, as compileTheme emits them (Astryx
 * 0.7.17 — the settings module is the compile's own serialization, so the
 * objects the build wrote are the in-memory compile's, key order included).
 * Null when the file is missing or unreadable.
 */
export function parseSettingsModuleShape(text) {
  if (typeof text !== 'string') return null;
  const shape = {};
  for (const key of ['tokens', 'typography', 'components']) {
    const marker = new RegExp(`(?:^|\\n)\\s*"?${key}"?\\s*:\\s*([{\\[])`).exec(text);
    if (!marker) continue;
    const start = marker.index + marker[0].length - 1;
    const slice = scanJsonValue(text, start);
    if (!slice) return null;
    try {
      shape[key] = JSON.parse(slice);
    } catch {
      return null;
    }
  }
  return shape;
}

/** The compile shape of the theme's written settings module, or null when unreadable. */
export function settingsModuleShapeOf(file) {
  try {
    return parseSettingsModuleShape(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

/** The exact property a dial on a part competes with there (Astryx 0.7.17 DIAL_PROPERTY). */
const DIAL_PROPERTY_OVER = {
  corners: /radius$/,
  spacing: /^(padding|gap)(-|$)/,
};

/**
 * The compile-comparison notes of one accepted row (Astryx 0.7.17
 * changeOnce): the already-shows note (with its mode sub-note) when the
 * accumulated build already showed what the row writes, and the
 * covered-paints notes of a plain fill setting on a part or of a
 * whole-theme color setting a part's fill covers. `commit` carries the
 * build's token changes, the unchanged flag and the commit notes the
 * last-build comparison is told from; `beforeShape`/`afterShape` are the
 * compile shapes the builds before and after the change wrote.
 */
export function editorCompileComparisonNotes(input, setting, {slug, data, commit, beforeShape, afterShape, like = null}) {
  const baseComponents = like ? packagedThemeBase(like)?.descriptor?.components ?? {} : {};
  const styled = editorStyledChanges(beforeShape, afterShape, {components: baseComponents}, editorDrawnAtRest(input));
  // Whether this change was compared with a readable last build (Astryx
  // 0.7.17 lastBuildCompared): with the last build unreadable or missing,
  // nothing was compared.
  const lastBuildCompared = !commit.notes.some(n => n.includes('could not be read') || n.includes('there was no last build'));
  // The exact property a dial on a part competes with there (Astryx 0.7.17
  // exactOver's DIAL_PROPERTY scan; looksOver, which reads the look dials'
  // part writes through compile diffs, is not yet ported — nor are the
  // own-source gates ownOverToken/ownPartHits/sourceSeed, the .theme.ts
  // analysis being unported).
  const exactOver =
    setting.source === 'dial' && setting.on && DIAL_PROPERTY_OVER[setting.thing]
      ? (data.settings.find(
          x =>
            x.source === 'property' &&
            DIAL_PROPERTY_OVER[setting.thing].test(x.thing) &&
            x.on &&
            partsOf(input, x).some(t => partsOf(input, setting).includes(t)) &&
            (x.when ?? '') === (setting.when ?? '') &&
            (x.state ?? '') === (setting.state ?? ''),
        ) ?? null)
      : null;
  // The role fonts a whole-theme font sits under (Astryx 0.7.17 roleOver).
  const exactFamily = role =>
    data.settings.find(x => x.source === 'token' && !x.on && !x.when && x.thing === `--font-family-${role}`);
  const roleOver =
    setting.thing === 'font' && !setting.on
      ? data.settings.filter(
          x =>
            x.thing === 'font' &&
            x.on &&
            ['body', 'heading'].includes(x.on) &&
            !exactFamily(x.on),
        )
      : [];
  const notes = [];
  // An accepted change that the theme already showed says so (Astryx
  // 0.7.17): the last build was compared, the change is no repeat, and no
  // token or style write moved.
  if (
    !exactOver &&
    !roleOver.length &&
    lastBuildCompared &&
    !commit.unchanged &&
    !commit.changed.length &&
    !styled.length
  ) {
    notes.push(`this changes nothing you see: the theme already shows ${describe(setting)} (it is saved, and stays when the base theme changes)`);
    // A mode's own setting under one the theme sets for every mode: that
    // one still draws the other modes, which this does not change.
    if (setting.mode) {
      const whole = data.settings.find(
        x =>
          x !== setting &&
          !x.mode &&
          x.source === setting.source &&
          x.thing === setting.thing &&
          (x.on ?? null) === (setting.on ?? null) &&
          (x.when ?? null) === (setting.when ?? null) &&
          (x.state ?? null) === (setting.state ?? null),
      );
      if (whole) {
        const others = modesOf(data).filter(m => m !== setting.mode);
        if (others.length) {
          notes.push(`your setting for every mode (${describe(whole)}) still draws ${others.join(' and ')}; to keep it for ${setting.mode} only, take that one back (this one stays): ${P} undo ${slug} ${undoArgs(whole)}`);
        }
      }
    }
  }
  return {notes, styled};
}

/**
 * The covered-paints notes of one accepted row (Astryx 0.7.17 changeOnce,
 * after s.note): a fill on the plain part covers the paints Core gives its
 * variants and states, said with the lines that change one of them or only
 * the part at rest; and a whole-theme color dial or token a plain part's
 * own fill covers no longer reaches that part.
 */
export function editorCoveredPaintNotes(input, setting, {slug, data, beforeShape, afterShape}) {
  const notes = [];
  const q = quoteCommandArgument;
  if (setting.on && !setting.state && !setting.when && /^background(-color)?$/.test(setting.thing)) {
    for (const t of partsOf(input, setting)) {
      const {rest, covered} = coveredPaints(input, t, setting.thing);
      if (!covered.length) continue;
      const all = [...new Set(covered.map(c => `${c.cond} (${c.token})`))];
      const named = [
        ...all.slice(0, 4),
        ...(all.length > 4 ? [`${all.length - 4} more`] : []),
      ];
      const lines = [
        ...new Set(
          covered
            .filter(c => c.flags)
            .map(
              c =>
                `${P} set ${slug} background-color ${q(String(setting.value))} --on ${t} ${c.flags}${setting.mode ? ` --mode ${setting.mode}` : ''}`,
            ),
        ),
      ];
      // Each chain starts with the undo of the fill just set: while it
      // stays, every variant and state keeps it.
      const undo = `${P} undo ${slug} ${undoArgs(setting)}`;
      notes.push(
        `${setting.mode ? `in ${setting.mode} mode, ` : ''}${t}'s fill now covers the fill Core gives it ${named.length > 1 ? 'in each of' : 'in'} ${named.join(', ')}, so ${named.length > 1 ? 'those no longer differ' : 'that no longer shows'}${
          rest
            ? `; to change only its fill at rest: ${undo}, then ${P} set ${slug} ${rest} ${q(String(setting.value))} --on ${t}${setting.mode ? ` --mode ${setting.mode}` : ''}`
            : ''
        }${lines.length ? `; to fill only one of them: ${undo}, then ${lines.slice(0, 3).join('; or ')}` : ''}`,
      );
    }
  }
  // A color dial or token that a plain part's own fill covers no longer
  // reaches that part where Core paints with it: said.
  if (!setting.on) {
    // The tokens this whole-theme setting writes: the token itself, or —
    // for a dial — the tokens the compile writes differently once the row
    // is in, read from the two builds' settings modules (upstream compiles
    // the dial-only subsets through compileTheme: dialTouched; the write
    // shapes the builds serialize carry the same diff, but for an exact
    // token setting covering a dial token, which the dial-only compile
    // would still count — a documented gap).
    const tokens = new Set();
    if (setting.source === 'token') tokens.add(setting.thing);
    else {
      for (const k of new Set([
        ...Object.keys(beforeShape?.tokens ?? {}),
        ...Object.keys(afterShape?.tokens ?? {}),
      ])) {
        if (JSON.stringify(beforeShape?.tokens?.[k] ?? null) !== JSON.stringify(afterShape?.tokens?.[k] ?? null)) tokens.add(k);
      }
    }
    for (const x of data.settings) {
      if (
        x === setting ||
        !x.on ||
        x.state ||
        x.when ||
        !/^background(-color)?$/.test(x.thing)
      )
        continue;
      const lost = [
        ...new Set(
          partsOf(input, x)
            .flatMap(t => coveredPaints(input, t, x.thing).covered)
            .filter(c => tokens.has(c.token))
            .filter(
              c =>
                !data.settings.some(
                  y =>
                    y.on === x.on &&
                    /^background(-color)?$/.test(y.thing) &&
                    c.flags != null &&
                    (`--when ${y.when}` === c.flags ||
                      `--state ${y.state}` === c.flags),
                ),
            )
            .map(c => c.cond),
        ),
      ];
      if (lost.length)
        notes.push(
          `${x.mode ? `in ${x.mode} mode, ` : ''}the fill set on ${x.on} (${x.value}) covers ${lost.join(', ')}, so ${setting.thing} does not reach ${x.on} there${x.mode ? ` (it does in ${x.mode === 'light' ? 'dark' : 'light'} mode)` : ''}`,
        );
    }
  }
  return notes;
}

/**
 * Save the settings, build and preview (Astryx 0.7.17 changeOnce's commit
 * half): the undo step is the settings before this change, a refused build
 * puts everything back, and the result is what the change renderer prints.
 */
async function finishSet(cwd, slug, data, setting, was, {png = false, held = [], dropped = null, note = null} = {}) {
  const f = themeFiles(cwd, slug);
  // The compile shape the last build wrote, read before this change's own
  // build writes over it: upstream recompiles the settings before the
  // change in memory; the build's settings module is that compile's own
  // serialization, byte for byte, so the written shape is the same pair.
  const beforeShape = settingsModuleShapeOf(f.settingsTs);
  const commit = await commitTheme(cwd, slug, data, {history: true, held});
  const afterShape = settingsModuleShapeOf(f.settingsTs);
  const input = editorPropertyChecksInput();
  const comparison = editorCompileComparisonNotes(input, setting, {
    slug, data, commit, beforeShape, afterShape, like: data.like ?? null,
  });
  const coveredNotes = editorCoveredPaintNotes(input, setting, {slug, data, beforeShape, afterShape});
  const notes = [];
  if (commit.unchanged) {
    notes.push(`no change: ${describe(setting)} is already set, so nothing was built and no undo step was added`);
  }
  // Phones keep the base theme's reading sizes (a coarse pointer below the
  // lg width), so a whole-theme size change says where it applies (Astryx
  // 0.7.17 changeOnce's notes, in its array order: before the already-shows
  // arm, the build's own notes and the census note).
  if (!setting.on && (['text-size', 'type'].includes(setting.thing) || /^--(font-size-|text-[a-z0-9-]+-(?:size|leading)$)/.test(setting.thing))) {
    notes.push('phones (touch screens below 1024px wide) keep the base theme reading sizes; this applies on wider or mouse screens');
  }
  notes.push(...comparison.notes);
  notes.push(...commit.notes);
  // The token setting's census note is output-only (Astryx 0.7.17
  // OUTPUT_ONLY_KEYS): it prints on the result's setting object as its
  // last key and joins the notes after the build's own, but the saved
  // row never carries it. The covered-paints notes follow it.
  if (note) notes.push(note);
  notes.push(...coveredNotes);
  if (dropped) {
    const m = /^([^:]+):\s*(.*?);?\s*$/.exec(dropped);
    notes.push(`the pasted text also held "${dropped}", which this did not set${m ? `: ${P} set ${slug} ${quoteCommandArgument(m[1].trim())} ${quoteCommandArgument(m[2].trim())} sets it` : ''}`);
  }
  const resultSetting = note ? {...setting, note} : setting;
  const {fields} = await previewFields(cwd, slug, commit.build, {png});
  return {
    type: 'themeEdit.set',
    data: {
      theme: slug,
      action: 'set',
      setting: resultSetting,
      ...(was != null && !commit.unchanged ? {was} : {}),
      changed: commit.changed,
      ...(commit.changedParts?.length ? {changedParts: commit.changedParts} : {}),
      notes,
      // What the whole-theme change leaves out, with the lines that reach
      // it (Astryx 0.7.17 leftOutParts); the text output prints it right
      // under the status line. `set` alone leaves notes, never undo.
      leftOut: leftOutParts(editorPropertyChecksInput(), slug, data, 'set', setting),
      problems: commit.problems,
      newProblems: commit.newProblems,
      files: {settings: shown(cwd, f.settings), css: shown(cwd, f.css), module: shown(cwd, f.js)},
      ...fields,
      wiring: appWiring(cwd, slug, data, commit.build),
    },
  };
}

export {editedThemes};
