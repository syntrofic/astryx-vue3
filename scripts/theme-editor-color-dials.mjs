// Color settings use the same request planner and mapping as the pinned Astryx editor.
import {alphaOf, readColor, splitEditorColorModes, splitTop} from './theme-editor-css-color.mjs';
import {planEditorPalette} from './theme-editor-palette-config.mjs';


function shadeOf(tools, stop) {
  return typeof tools.shade === 'function' ? tools.shade(stop) : String(Math.round(stop * 100) / 100);
}

/** The stable identity of one palette contrast check (Astryx paletteCheckKey). */
export function paletteCheckKey(check) {
  return `palette|${check.token}|${check.mode}|${check.against}`;
}

function dialChecks(mapping, dial, modes) {
  return mapping.contrast.filter(check =>
    (mapping.tokens[check.token]?.family === dial || check.dials?.includes(dial)) && modes.includes(check.mode));
}

function contrastNote(check, dial, tools) {
  return check.note ||
    `${check.token} reads at only ${check.ratio}:1 in ${check.mode} on ${check.against} (needs ${check.needs}:1) even at shade ${shadeOf(tools, check.stop)}, the most contrasting one: pick a lighter or darker ${dial}, or set ${check.token} exactly`;
}

function exactSettingNotes(mapping, dial, modes, tools) {
  const token = tools.paletteToken(dial);
  const exact = mapping.exact?.[token];
  const notes = [];
  if (exact) {
    const shown = modes.filter(mode => exact[mode]).map(mode => `${exact[mode]}${modes.length > 1 ? ` in ${mode}` : ''}`).join(' and ');
    notes.push(`${token} uses your exact setting (${shown}), not the generated ${dial} shade: an exact setting wins${dial === 'neutral' ? '' : '; the text on it is picked to read on your color'}${dial === 'accent' ? ', and the focus ring keeps following it' : ''}`);
  }
  const unread = mapping.unread?.[token];
  if (unread) {
    notes.push(`${token} keeps your exact setting (${unread}), which the editor cannot read as one color${exact ? ' in every mode' : ''}: an exact setting wins, so the generated ${dial} shade does not show${dial === 'neutral' ? '' : ' there, and the text on it is not checked against your color: set a fixed color, or set the text color on it exactly'}`);
  }
  return notes;
}

export function readEditorColor(value) {
  // The fixed seed reader is value-shaped (`parseColor(value)`), not
  // string-shaped: its color helpers coerce with String() before reading.
  // Keep that oracle behavior here, so array-like/theme-source values and
  // objects with a meaningful toString() read exactly as upstream seeds do.
  const text = String(value ?? '').trim();
  if (/^transparent$/i.test(text)) return {r: 0, g: 0, b: 0, a: 0};
  const color = readColor(text);
  if (!color) return null;
  const [r, g, b] = color.rgb;
  return {r, g, b, a: color.alpha};
}

export function parsePaletteSeed(value, hex) {
  const color = readEditorColor(value);
  return color && color.a >= 1 ? hex([color.r, color.g, color.b]) : null;
}

export function mapEditorColors({seeds, vibrancy, exact, base, tokenDefaults, rootMode, tools, paletteInput, fail}) {
  const read = readEditorColor;
  const authored = paletteInput?.authoredTokens ?? {};
  const ownSide = (token, mode) => {
    const value = Object.hasOwn(authored, token) ? authored[token] : undefined;
    if (Array.isArray(value)) return value[mode === 'dark' ? 1 : 0];
    return splitEditorColorModes(value)?.[mode] ?? value;
  };
  const settingOf = (token, mode) => ownSide(token, mode) ?? exact.get(token)?.[mode];
  const sourceWarnings = [];
  const dials = tools.PALETTE_DIALS.flatMap(id => {
    if (!seeds.has(id)) return [];
    const token = tools.paletteToken(id);
    const seed = seeds.get(id);
    // The neutral dial stays the common source of grays even if the author sets one surface.
    const ownSeed = id === 'neutral' ? null : parsePaletteSeed(ownSide(token, 'light'), tools.hex);
    if (ownSeed && ownSeed !== seed) sourceWarnings.push(`The theme source sets ${token}; ${id} shades use ${ownSeed} as their seed.`);
    return [{id, seed: ownSeed ?? seed, source: ownSeed ? token : null, value: seed}];
  });
  function colorIn(value, mode, seen = new Set()) {
    if (read(value)) return value.trim();
    const text = value?.trim() ?? '';
    const fn = /^([a-z-]+)\((.*)\)$/is.exec(text);
    if (!fn) return null;
    const name = fn[1].toLowerCase();
    const args = splitTop(fn[2], ',').map(arg => arg.trim());
    if (name === 'light-dark') {
      return args.length === 2 ? colorIn(args[mode === 'dark' ? 1 : 0], mode, seen) : null;
    }
    if (name !== 'var') {
      const resolved = text.replace(/var\(\s*(--[a-z0-9-]+)\s*\)/gi, (reference, token) =>
        colorIn(`var(${token})`, mode, seen) ?? reference,
      );
      return resolved !== text && read(resolved) ? resolved : null;
    }
    const [token, ...fallback] = args;
    if (!/^--[a-z0-9-]+$/i.test(token) || seen.has(token)) return null;
    const visited = new Set([...seen, token]);
    return colorIn(settingOf(token, mode) ?? base[mode]?.[token], mode, visited) ??
      (fallback.length ? colorIn(fallback.join(','), mode, visited) : null);
  }
  const context = {
    base,
    has: token => Object.hasOwn(tokenDefaults, token),
    reader: {
      rgb: value => {
        const color = read(value);
        return color && [color.r, color.g, color.b];
      },
      alpha: alphaOf,
    },
    settingOf,
    colorIn,
    setExactly: token => exact.has(token),
    setLine: paletteInput?.setLine,
  };
  const plan = planEditorPalette({dials, vibrancy, previousVibrancy: paletteInput?.previousVibrancy,
    existing: paletteInput?.config, context, tools, fail,
    previousSeeds: paletteInput?.previousSeeds, previousMode: paletteInput?.previousMode,
    configWrittenByEditor: paletteInput?.configWrittenByEditor,
    file: paletteInput?.configFile ?? paletteInput?.file,
    vibrancyCommand: paletteInput?.vibrancyCommand});
  if (!plan) return;
  const {config, candidate, warnings} = plan;
  if (!dials.length) return {config, candidate, warnings, vibrancy};
  const mapping = tools.mapPalette(candidate, dials, plan.fills, context);
  const palette = {};
  const uses = {};
  const modes = rootMode ? [rootMode] : ['light', 'dark'];
  const tokens = {};
  for (const [id, family] of Object.entries(candidate.palette)) {
    palette[id] = {light: family.light, dark: family.dark};
  }
  for (const [token, mapped] of Object.entries(mapping.tokens)) {
    tokens[token] = [mapped.light.color, mapped.dark.color];
    for (const mode of modes) {
      if (exact.get(token)?.[mode] != null) continue;
      const stop = mapped[mode];
      if (stop.family === 'black' || stop.family === 'white') continue;
      const family = uses[stop.family ?? mapped.family] ??= {};
      const stops = family[mode] ??= {};
      (stops[stop.stop] ??= []).push(`${token}${stop.alpha ? ` (opacity ${stop.alpha})` : ''}`);
    }
  }
  const lifts = {};
  for (const [part, scope, ground] of tools.LIFT_PARTS) {
    const lift = mapping.lift?.[ground];
    if (lift?.light && lift.dark) (lifts[part] ??= {})[scope] = lift;
  }
  const contrastWarnings = [];
  const failures = [];
  for (const dial of dials) {
    contrastWarnings.push(...exactSettingNotes(mapping, dial.id, modes, tools));
    for (const check of dialChecks(mapping, dial.id, modes)) {
      if (check.note || !check.pass) {
        const text = contrastNote(check, dial.id, tools);
        contrastWarnings.push(text);
        if (!check.pass) {
          failures.push({key: paletteCheckKey(check), text, ...(check.fix ? {fix: check.fix} : {})});
        }
      } else if (check.stop !== check.preferred) {
        contrastWarnings.push(`${check.token} uses shade ${shadeOf(tools, check.stop)} in ${check.mode}, not ${shadeOf(tools, check.preferred)}, so it reads at ${check.ratio}:1 on ${check.against}`);
      }
    }
  }
  const allWarnings = [...new Set([...sourceWarnings, ...warnings, ...contrastWarnings])];
  const uniqueFailures = [...new Map(failures.map(failure => [failure.key, failure])).values()];
  return {config, candidate, vibrancy, tokens, lifts, warnings: allWarnings,
    contrast: mapping.contrast, failures: uniqueFailures,
    previewColors: {palette, seeds: Object.fromEntries(dials.map(({id, seed}) => [id, seed])), uses}};
}
