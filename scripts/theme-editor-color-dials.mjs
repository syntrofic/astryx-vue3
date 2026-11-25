// Color settings use the same request planner and mapping as the pinned Astryx editor.
import {alphaOf, readColor, splitEditorColorModes, splitTop} from './theme-editor-css-color.mjs';
import {planEditorPalette} from './theme-editor-palette-config.mjs';

export function readEditorColor(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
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
    return [{id, seed: ownSeed ?? seed}];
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
  };
  const plan = planEditorPalette({dials, vibrancy, previousVibrancy: paletteInput?.previousVibrancy,
    existing: paletteInput?.config, context, tools, fail});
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
  const contrastWarnings = mapping.contrast.filter(check => !check.pass && modes.includes(check.mode)).map(check => {
    const {token, mode, against, ratio, needs, stop, note} = check;
    const family = mapping.tokens[token]?.family ?? check.dials?.[0];
    return note || `${token} reads at only ${ratio}:1 in ${mode} on ${against} (needs ${needs}:1) even at shade ${tools.shade(stop)}, the most contrasting one${family ? `: pick a lighter or darker ${family}, or set ${token} exactly` : ''}.`;
  });
  return {config, candidate, vibrancy, tokens, lifts, warnings: [...sourceWarnings, ...warnings, ...contrastWarnings],
    previewColors: {palette, seeds: Object.fromEntries(dials.map(({id, seed}) => [id, seed])), uses}};
}
