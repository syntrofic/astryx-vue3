// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Post-compile contrast color arithmetic for the Vue theme editor.
 * @input CSS color strings, partly resolved custom-property values, and a mode
 * @output normalized colors, alpha compositing, WCAG contrast ratios, and fill reads
 * @position Standalone contrast infrastructure; adapts the fixed CLI's color
 *   semantics to the in-memory Vue compile without importing React or StyleX.
 */

import {alphaOf, readColor, splitEditorColorModes, splitTop} from './theme-editor-css-color.mjs';

/** @param {unknown} value @returns {string} */
export const colorString = value => String(value ?? '').trim();

/** @typedef {[number, number, number]} Rgb */

/**
 * An RGB array as hex, channels rounded and clipped as the fixed editor's
 * `hex` writes them. This rounding is part of the oracle's contrast
 * arithmetic: ratios are measured on the rounded color.
 * @param {number[]} rgb
 */
export const hexRgb = rgb =>
  `#${rgb
    .slice(0, 3)
    .map(x =>
      Math.round(Math.max(0, Math.min(255, x)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;

/** An sRGB channel (0..255) in linear light. @param {number} c */
export const srgbToLinear = c => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

/** A linear-light channel back to sRGB, rounded and clipped as CSS writes it. @param {number} channel */
const linearToSrgb = channel => {
  const value =
    channel <= 0.0031308
      ? channel * 12.92
      : 1.055 * Math.pow(channel, 1 / 2.4) - 0.055;
  return Math.round(Math.min(255, Math.max(0, value * 255)));
};

/** Linear sRGB to OKLab. @param {number[]} lin @returns {number[]} */
function linearToOklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** @param {number} lightness @param {number} a @param {number} b @returns {Rgb} */
function oklabToLinearRgb(lightness, a, b) {
  const lRoot = lightness + 0.3963377774 * a + 0.2158037573 * b;
  const mRoot = lightness - 0.1055613458 * a - 0.0638541728 * b;
  const sRoot = lightness - 0.0894841775 * a - 1.291485548 * b;
  const l = lRoot ** 3;
  const m = mRoot ** 3;
  const s = sRoot ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/**
 * A color in OKLab (lightness, a, b), from its sRGB channels: what the eye
 * sees as close or far ({@link oklabDistance}).
 * @param {Rgb} rgb
 */
export function oklabOf(rgb) {
  return linearToOklab(rgb.map(srgbToLinear));
}

/**
 * How far apart two colors look: their distance in OKLab (0 the same; about
 * 0.02 the least a person tells apart).
 * @param {Rgb} a @param {Rgb} b
 */
export function oklabDistance(a, b) {
  const x = oklabOf(a);
  const y = oklabOf(b);
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

/** Whether an OKLCh triple is inside the sRGB gamut. */
function oklchInGamut(lightness, chroma, hue) {
  const radians = (hue * Math.PI) / 180;
  const [red, green, blue] = oklabToLinearRgb(
    lightness,
    chroma * Math.cos(radians),
    chroma * Math.sin(radians),
  );
  return (
    red >= -0.001 &&
    red <= 1.001 &&
    green >= -0.001 &&
    green <= 1.001 &&
    blue >= -0.001 &&
    blue <= 1.001
  );
}

/** OKLCh to hex, lightness ends first. */
function oklchToHex(lightness, chroma, hue) {
  if (lightness <= 0) return '#000000';
  if (lightness >= 1) return '#ffffff';
  const radians = (hue * Math.PI) / 180;
  const [red, green, blue] = oklabToLinearRgb(
    lightness,
    chroma * Math.cos(radians),
    chroma * Math.sin(radians),
  );
  return hexRgb([
    linearToSrgb(Math.max(0, red)),
    linearToSrgb(Math.max(0, green)),
    linearToSrgb(Math.max(0, blue)),
  ]);
}

/** The most chroma the sRGB gamut holds at a hue and lightness, by bisection. */
function maxOklchChroma(hue, lightness) {
  let low = 0;
  let high = 0.4;
  for (let index = 0; index < 20; index++) {
    const middle = (low + high) / 2;
    if (oklchInGamut(lightness, middle, hue)) low = middle;
    else high = middle;
  }
  return low;
}

/** OKLCh to hex, the chroma clipped into the sRGB gamut when it must be. */
function oklchClampedHex(lightness, chroma, hue) {
  if (oklchInGamut(lightness, chroma, hue)) return oklchToHex(lightness, chroma, hue);
  return oklchToHex(lightness, maxOklchChroma(hue, lightness), hue);
}

/**
 * A hex color in OKLCh, as the fixed palette generator reads it.
 * @param {string} hexValue
 * @returns {{L: number, C: number, H: number} | null}
 */
export function hexToOklch(hexValue) {
  const rgb = parseContrastColor(hexValue);
  if (!rgb) return null;
  const [lightness, a, b] = linearToOklab([
    srgbToLinear(rgb.r),
    srgbToLinear(rgb.g),
    srgbToLinear(rgb.b),
  ]);
  let hue = (Math.atan2(b, a) * 180) / Math.PI;
  if (hue < 0) hue += 360;
  return {L: lightness, C: Math.sqrt(a * a + b * b), H: hue};
}

/**
 * A hex color as OKLab coordinates (lightness, a, b), the fixed editor's
 * `oklabCoordinates`.
 * @param {string} hexValue
 * @returns {[number, number, number] | null}
 */
export function oklabCoordinates(hexValue) {
  const value = hexToOklch(hexValue);
  if (!value) return null;
  const radians = (value.H * Math.PI) / 180;
  return [value.L, value.C * Math.cos(radians), value.C * Math.sin(radians)];
}

/**
 * OKLab coordinates back to hex, gamut-clipped as the fixed editor's
 * `oklabCoordinatesToHex` writes them.
 * @param {[number, number, number]} coordinates
 */
export function oklabCoordinatesToHex(coordinates) {
  const [lightness, a, b] = coordinates;
  const chroma = Math.sqrt(a * a + b * b);
  const hue = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  return oklchClampedHex(Math.min(1, Math.max(0, lightness)), chroma, hue);
}

/** @param {unknown} value @returns {{r: number, g: number, b: number, a: number} | null} */
export function parseContrastColor(value) {
  const read = readColor(colorString(value));
  if (!read) return null;
  const [r, g, b] = read.rgb;
  return {r, g, b, a: read.alpha};
}

/** @param {unknown} value @returns {number} */
export function contrastAlphaOf(value) {
  return alphaOf(colorString(value));
}

/** @param {{r: number, g: number, b: number, a?: number}} color @returns {number} */
export function relativeLuminance(color) {
  const channel = v => {
    const c = Math.max(0, Math.min(255, v)) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
}

/**
 * Composite one possibly translucent foreground over an opaque backdrop.
 * @param {{r: number, g: number, b: number, a?: number}} fg
 * @param {{r: number, g: number, b: number, a?: number}} bg
 */
export function compositeOver(fg, bg) {
  const a = fg.a ?? 1;
  if (a >= 1) return {...fg, a: 1};
  if (a <= 0) return {...bg, a: bg.a ?? 1};
  const out = channel => a * fg[channel] + (1 - a) * bg[channel];
  return {r: out('r'), g: out('g'), b: out('b'), a: 1};
}

/**
 * WCAG 2.x contrast ratio. A translucent foreground composits over the
 * background first, matching the fixed editor's measurement.
 * @param {unknown} foreground @param {unknown} background
 */
export function contrastRatio(foreground, background) {
  let fg = typeof foreground === 'string' ? parseContrastColor(foreground) : foreground;
  const bg = typeof background === 'string' ? parseContrastColor(background) : background;
  if (!fg || !bg) return null;
  if ((fg.a ?? 1) < 1) fg = compositeOver(fg, {...bg, a: 1});
  const x = relativeLuminance(fg);
  const y = relativeLuminance(bg);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Split `light-dark(light, dark)` and pick a mode. Nested functions are kept intact. */
export function colorForMode(value, mode) {
  const split = splitEditorColorModes(colorString(value));
  return split ? split[mode === 'dark' ? 'dark' : 'light'] : colorString(value);
}

/**
 * Resolve exact and embedded var() references against a flat token map. This
 * deliberately has a fixed iteration bound; unresolved references stay as CSS.
 * @param {unknown} value @param {Record<string, string>} tokens
 */
export function resolveCssVars(value, tokens, {mode, maxDepth = 8} = {}) {
  let current = colorForMode(value, mode);
  for (let depth = 0; depth < maxDepth; depth++) {
    let changed = false;
    current = current.replace(/var\((--[\w-]+)(?:\s*,\s*([^()]*))?\)/g, (all, name, fallback) => {
      if (!Object.hasOwn(tokens, name)) return fallback != null ? colorForMode(fallback, mode) : all;
      changed = true;
      return colorForMode(tokens[name], mode);
    });
    current = colorForMode(current, mode);
    if (!changed) break;
  }
  return current.trim();
}

/**
 * A fill is transparent when its color parses with zero alpha, or when it is
 * the CSS none/transparent keyword. Gradients are handled by their color stops.
 */
export function transparentFill(value) {
  const text = colorString(value).toLowerCase();
  return !text || text === 'transparent' || text === 'none' || contrastAlphaOf(text) === 0;
}

/**
 * The darkest plausible color behind text drawn over a gradient/image value.
 * This intentionally follows the fixed editor's conservative direction: when
 * one stop can be read, use the stop least favorable to the foreground.
 * @param {string} image @param {string} foreground
 */
export function colorBehindText(image, foreground) {
  const text = colorString(image);
  if (!/gradient\(/i.test(text)) return null;
  const colors = [];
  const colorPattern = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|hwb\([^)]*\)|oklch\([^)]*\)|oklab\([^)]*\)|lab\([^)]*\)|lch\([^)]*\)|color-mix\([^)]*\)|var\(--[\w-]+(?:\s*,\s*[^)]*)?\)|\b(?:transparent|black|white|red|blue|green|yellow|gray|grey)\b/gi;
  for (const match of text.matchAll(colorPattern)) colors.push(match[0]);
  if (!colors.length) return null;
  const fg = parseContrastColor(foreground);
  if (!fg) return colors[0];
  let worst = colors[0];
  let worstRatio = Infinity;
  for (const color of colors) {
    const ratio = contrastRatio(fg, color);
    if (ratio != null && ratio < worstRatio) {
      worstRatio = ratio;
      worst = color;
    }
  }
  return worst;
}

/**
 * The WCAG contrast ratio of two RGB arrays, exactly as the fixed editor
 * measures it: luminance is taken of each color's rounded hex channels.
 * @param {number[]} a @param {number[]} b
 */
export function ratioRgb(a, b) {
  const lum = rgb => {
    const hexed = hexRgb(rgb);
    const value = parseInt(hexed.slice(1), 16);
    const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map(srgbToLinear);
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/**
 * Composite `over` at `alpha` over `under`, as the opaque color the eye sees
 * (the fixed editor's array-shaped compositeOver).
 * @param {number[]} over @param {number} alpha @param {number[]} under
 * @returns {Rgb}
 */
export const compositeArrayOver = (over, alpha, under) =>
  /** @type {Rgb} */ (
    over.map((c, i) => c * alpha + under[i] * (1 - alpha))
  );

/**
 * The plain black or white that stands out most from a drawn color: what a
 * fix sets text or a border to so it reads.
 * @param {Rgb} rgb
 */
export function plainOn(rgb) {
  return ratioRgb([0, 0, 0], rgb) >= ratioRgb([255, 255, 255], rgb)
    ? '#000000'
    : '#ffffff';
}

/**
 * A color moved toward black or white (whichever stands out on the grounds)
 * just far enough to reach a contrast on each: the nearest color that
 * reads, so a muted gray stays a gray. The exact fixed-editor repair.
 * @param {Rgb} from
 * @param {Rgb[]} grounds the first decides black or white
 * @param {number} need
 * @returns {string}
 */
export function nearestReading(from, grounds, need) {
  const to = plainOn(grounds[0]);
  const end = /** @type {Rgb} */ (parseColorArray(to));
  for (let i = 0; i <= 100; i++) {
    const c = /** @type {Rgb} */ (
      from.map((v, k) => Math.round(v + ((end[k] - v) * i) / 100))
    );
    if (grounds.every(g => ratioRgb(c, g) >= need)) return hexRgb(c);
  }
  return to;
}

/** A fixed color as an RGB array (no alpha), the fixed editor's parseColor. @param {unknown} value @returns {Rgb | null} */
export function parseColorArray(value) {
  const read = readColor(colorString(value));
  return read ? [read.rgb[0], read.rgb[1], read.rgb[2]] : null;
}

/**
 * A value as one color in a mode, resolved through `light-dark()` halves and
 * chained lone `var()` references against a flat token map, exactly the loop
 * the fixed editor's contrast families share (bounded at `depth` passes).
 * Embedded var()s inside a larger value are not resolved here.
 * @param {unknown} value @param {string} mode @param {Record<string, string>} tokens
 */
export function inModeValue(value, mode, tokens = {}, {depth = 4} = {}) {
  let x = String(value ?? '').trim();
  for (let i = 0; i < depth; i++) {
    const pair = /^light-dark\((.*)\)$/is.exec(x);
    if (pair) {
      const halves = splitTop(pair[1], ',');
      if (halves.length === 2) x = halves[mode === 'light' ? 0 : 1].trim();
    }
    const ref = /^var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)$/.exec(x);
    if (!ref) break;
    x = String(tokens[ref[1]] ?? '');
  }
  return x;
}

/** Split a CSS box/text shadow into top-level layers. */
export const splitShadowLayers = value => splitTop(colorString(value), ',').map(part => part.trim()).filter(Boolean);

/** True when a shadow layer carries a visible color and non-zero geometry. */
export function visibleShadow(layer) {
  const text = colorString(layer);
  if (!text || /^none$/i.test(text)) return false;
  const zero = /(?:^|\s)0(?:px)?(?:\s+0(?:px)?){1,3}(?=\s|$)/.test(text);
  return !zero || !/^(?:inset\s+)?0(?:px)?\s+0(?:px)?(?:\s+0(?:px)?){1,2}/i.test(text);
}

/** Read the first color-like token from a shadow layer, after var resolution. */
export function shadowColor(layer) {
  const match = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|hwb\([^)]*\)|oklch\([^)]*\)|oklab\([^)]*\)|lab\([^)]*\)|lch\([^)]*\)|color-mix\([^)]*\)|var\(--[\w-]+(?:\s*,\s*[^)]*)?\)|\b(?:transparent|black|white)\b/i.exec(colorString(layer));
  return match?.[0] ?? null;
}
