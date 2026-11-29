// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file The CSS color reader: a CSS color to RGB as CSS Color 4 reads it,
 * and its relative luminance. One reader for the theme editor and the
 * export.
 * @input A CSS color value
 * @output RGB, alpha, OKLab, and relative luminance
 * Adapted from Astryx 0.7.17 foundation/color/css-color.mjs.
 */

import {createRequire} from 'node:module';
import {namedColors} from './theme-editor-named-colors.mjs';
import {
  editorCssProperties,
  editorCssTypeMatches,
  editorIsSafeValue,
  editorOwnLabel,
  editorRepairReads,
  editorValueLabel,
  editorValueMeant,
  withoutCopyDebris,
} from './theme-editor-value-validation.mjs';

/**
 * Whether css-tree loads: css-tree 3.2.1, the version the fixed Astryx
 * 0.7.17 CLI pins, from this repository's own dependencies. Used only for
 * the `<color>` type verdict the reference editor asks css-tree for when
 * math or a variable sits inside a color function; the fixed-color reader
 * below stays the handwritten port.
 */
let cssTreeLoads;
function cssTreeAvailable() {
  if (cssTreeLoads !== undefined) return cssTreeLoads;
  try {
    createRequire(import.meta.url)('css-tree');
    cssTreeLoads = true;
  } catch {
    cssTreeLoads = false;
  }
  return cssTreeLoads;
}

/**
 * Whether css-tree's `<color>` type matches one value, as Astryx 0.7.17
 * matchType('color', value) reads it (api/theme-edit/_css.mjs): CSS Values
 * 4 math typing and each var() tried as ordinary values. Null when
 * css-tree is unavailable.
 */
function matchCssColorType(value) {
  if (!cssTreeAvailable()) return null;
  return editorCssTypeMatches('color', value);
}

// This reader only needs own-key lookups in its two flat string tables.
const wordTable = table => Object.assign(Object.create(null), table);

// Match the CSS numeric token consumed by the fixed color grammar. Comments
// can surround the one token but cannot split its number and unit.
function cssNumber(value) {
  const token = value.replace(/\/\*[\s\S]*?\*\//g, ' ').trim();
  const match = /^([+-]?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?)(%|[a-z][a-z0-9-]*)?$/i.exec(token);
  if (!match) return null;
  return {value: Number(match[1]), unit: match[2]?.toLowerCase() ?? ''};
}

/**
 * A value split at `sep` outside brackets: `a(b, c), d` by `,` is
 * [`a(b, c)`, ` d`]. A space separator also splits runs of spaces.
 * @param {string} v
 * @param {',' | ' ' | '/'} sep
 * @returns {string[]}
 */
export function splitTop(v, sep) {
  /** @type {string[]} */
  const out = [];
  let depth = 0;
  let cur = '';
  for (const c of v) {
    if (c === '(') depth++;
    if (c === ')') depth--;
    if (depth === 0 && (sep === ' ' ? /\s/.test(c) : c === sep)) {
      if (cur.trim() || sep === ',') out.push(cur);
      cur = '';
    } else cur += c;
  }
  if (cur.trim() || sep === ',') out.push(cur);
  return out.filter(x => sep === ',' || x.trim());
}

export function splitEditorColorModes(value) {
  if (typeof value !== 'string') return null;
  const inner = /^light-dark\((.*)\)$/is.exec(value.trim())?.[1];
  if (inner == null) return null;
  const halves = splitTop(inner, ',').map(half => half.trim());
  return halves.length === 2 && halves.every(Boolean)
    ? {light: halves[0], dark: halves[1]}
    : null;
}

/** @param {number} lightness @param {number} a @param {number} b @returns {[number, number, number]} */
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

/** @param {number[]} rgb */
const hex = rgb =>
  `#${rgb
    .slice(0, 3)
    .map(x =>
      Math.round(Math.max(0, Math.min(255, x)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;

/** @typedef {[number, number, number]} Rgb */

/** The CSS named colors. */
const NAMED = wordTable(namedColors);

/** The functions that give one fixed color from numbers. */
const FIXED = /^(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)$/i;

/** The `color()` spaces this reader converts to sRGB. */
const COLOR_SPACES = [
  'srgb',
  'srgb-linear',
  'display-p3',
  'a98-rgb',
  'prophoto-rgb',
  'rec2020',
  'xyz',
  'xyz-d50',
  'xyz-d65',
];

/** Each RGB space's transfer to linear light, and its matrix to XYZ D65 (D50 for ProPhoto). */
const RGB_SPACES =
  /** @type {Record<string, {lin: (v: number) => number, m: number[][], d50?: boolean}>} */ ({
    'display-p3': {
      lin: v =>
        Math.abs(v) <= 0.04045
          ? v / 12.92
          : Math.sign(v) * ((Math.abs(v) + 0.055) / 1.055) ** 2.4,
      m: [
        [0.4865709486482162, 0.26566769316909306, 0.1982172852343625],
        [0.2289745640697488, 0.6917385218365064, 0.079286914093745],
        [0, 0.04511338185890264, 1.043944368900976],
      ],
    },
    'a98-rgb': {
      lin: v => Math.sign(v) * Math.abs(v) ** (563 / 256),
      m: [
        [0.5766690429101305, 0.1855582379065463, 0.1882286462349947],
        [0.29734497525053605, 0.6273635662554661, 0.0752914584939979],
        [0.02703136138641234, 0.07068885253582723, 0.9913375368376388],
      ],
    },
    rec2020: {
      lin: v => {
        const a = 1.09929682680944;
        const b = 0.018053968510807;
        return Math.abs(v) < b * 4.5
          ? v / 4.5
          : Math.sign(v) * ((Math.abs(v) + a - 1) / a) ** (1 / 0.45);
      },
      m: [
        [0.6369580483012914, 0.14461690358620832, 0.1688809751641721],
        [0.2627002120112671, 0.6779980715188708, 0.05930171646986196],
        [0, 0.028072693049087428, 1.060985057710791],
      ],
    },
    'prophoto-rgb': {
      lin: v =>
        Math.abs(v) <= 16 / 512 ? v / 16 : Math.sign(v) * Math.abs(v) ** 1.8,
      m: [
        [0.7977604896723027, 0.13518583717574031, 0.0313493495815248],
        [0.2880711282292934, 0.7118432178101014, 0.00008565396060525902],
        [0, 0, 0.8251046025104601],
      ],
      d50: true,
    },
  });

/** XYZ D50 to XYZ D65 (Bradford). @param {number[]} c */
const d50ToD65 = ([x, y, z]) => [
  0.955473421488075 * x - 0.02309845494876471 * y + 0.06325924320057072 * z,
  -0.0283697093338637 * x + 1.0099953980813041 * y + 0.021041441191917323 * z,
  0.012314014864481998 * x - 0.020507649298898964 * y + 1.330365926242124 * z,
];

/** @typedef {{n: number, unit: string}} Num */

/** One number with its unit, or null. @param {string} part @param {boolean} modern */
function num(part, modern) {
  if (modern && part.toLowerCase() === 'none') return {n: 0, unit: ''};
  // Read as CSS reads a number: `255.` is none.
  const c = cssNumber(part);
  return c && ['', '%', 'deg', 'grad', 'rad', 'turn'].includes(c.unit)
    ? {n: c.value, unit: c.unit}
    : null;
}

/**
 * The parts of a color function body as CSS Color 4 reads them: three
 * channels and an optional alpha, either comma-separated (rgb() and hsl()
 * only, alpha as the fourth) or space-separated with `/ alpha`. Null when
 * the body is not one of those shapes.
 * @param {string} fn
 * @param {string} body
 * @returns {{channels: Num[], alpha: number} | null}
 */
function args(fn, body) {
  /** @type {string[]} */
  let channels;
  /** @type {string | undefined} */
  let alpha;
  const legacy = body.includes(',');
  if (legacy) {
    if (!/^(rgba?|hsla?)$/i.test(fn) || body.includes('/')) return null;
    const parts = body.split(',').map(x => x.trim());
    if (parts.length !== 3 && parts.length !== 4) return null;
    if (parts.some(x => !x || /\s/.test(x))) return null;
    channels = parts.slice(0, 3);
    alpha = parts[3];
  } else {
    const [left, right, ...extra] = body.split('/');
    if (extra.length) return null;
    channels = left.trim().split(/\s+/).filter(Boolean);
    if (right !== undefined) {
      alpha = right.trim();
      if (!alpha || /\s/.test(alpha)) return null;
    }
  }
  if (channels.length !== 3) return null;
  const read = channels.map(x => num(x, !legacy));
  if (read.some(x => !x)) return null;
  // The comma (legacy) syntax as CSS Color 4 takes it: rgb() with all
  // numbers or all percentages, hsl() with a hue and two percentages. Bare
  // numbers for saturation and lightness, or mixed rgb() channels, are the
  // space-separated syntax's only: browsers drop them written with commas.
  if (legacy) {
    const units = /** @type {Num[]} */ (read).map(x => x.unit);
    const ok = /^rgba?$/i.test(fn)
      ? units.every(u => u === '') || units.every(u => u === '%')
      : ['', 'deg', 'grad', 'rad', 'turn'].includes(units[0]) &&
        units[1] === '%' &&
        units[2] === '%';
    if (!ok) return null;
  }
  let a = 1;
  if (alpha !== undefined) {
    const v = num(alpha, !legacy);
    if (!v || (v.unit && v.unit !== '%')) return null;
    a = Math.max(0, Math.min(1, v.unit === '%' ? v.n / 100 : v.n));
  }
  return {channels: /** @type {Num[]} */ (read), alpha: a};
}

/** A hue in degrees, from 0 up to 360. @param {Num} h */
const degrees = h => {
  const d =
    h.unit === 'turn'
      ? h.n * 360
      : h.unit === 'rad'
        ? (h.n * 180) / Math.PI
        : h.unit === 'grad'
          ? h.n * 0.9
          : h.n;
  return ((d % 360) + 360) % 360;
};

/** A number, with `%` read against `full`. @param {Num} v @param {number} full */
const amount = (v, full) => (v.unit === '%' ? (v.n / 100) * full : v.n);

/** @param {number} v @param {number} lo @param {number} hi */
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** @param {number[]} lin linear sRGB @returns {Rgb} */
const fromLinear = lin =>
  /** @type {Rgb} */ (
    lin.map(c => {
      const v = Math.max(0, Math.min(1, c));
      return (
        255 *
        (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)
      );
    })
  );

/** @param {number} h degrees, 0 to 360 @param {number} s @param {number} l 0..1 @returns {Rgb} */
function hslToRgb(h, s, l) {
  /** @param {number} n */
  const f = n => {
    const k = (n + h / 30) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

/** @param {number} l @param {number} a @param {number} b CIE Lab (D50) @returns {Rgb} */
function labToRgb(l, a, b) {
  const fy = (l + 16) / 116;
  const fx = fy + a / 500;
  const fz = fy - b / 200;
  const e = 216 / 24389;
  const k = 24389 / 27;
  const x = ((fx ** 3 > e ? fx ** 3 : (116 * fx - 16) / k) * 0.3457) / 0.3585;
  const y = l > k * e ? fy ** 3 : l / k;
  const z =
    ((fz ** 3 > e ? fz ** 3 : (116 * fz - 16) / k) * (1 - 0.3457 - 0.3585)) /
    0.3585;
  // XYZ D50 to linear sRGB (D65), Bradford-adapted.
  return fromLinear([
    3.1341359569958707 * x - 1.6173863321612538 * y - 0.4906619460083532 * z,
    -0.978795502912089 * x + 1.916254567259524 * y + 0.03344273116131949 * z,
    0.07195537988411677 * x - 0.2289768264158322 * y + 1.405386058324125 * z,
  ]);
}

/** @param {number} l @param {number} a @param {number} b OKLab @returns {Rgb} */
function oklabToRgb(l, a, b) {
  return fromLinear(oklabToLinearRgb(l, a, b));
}

/**
 * A `color()` value in sRGB: srgb as it is, the other RGB spaces and
 * XYZ through linear light and XYZ D65, clipped to the sRGB gamut.
 * @param {string} space @param {number[]} c 0..1
 * @returns {Rgb}
 */
function colorSpaceToRgb(space, c) {
  if (space === 'srgb')
    return /** @type {Rgb} */ (c.map(v => clamp(v, 0, 1) * 255));
  if (space === 'srgb-linear') return fromLinear(c);
  /** @type {number[]} */
  let xyz;
  if (space === 'xyz' || space === 'xyz-d65') xyz = c;
  else if (space === 'xyz-d50') xyz = d50ToD65(c);
  else {
    const rgb = RGB_SPACES[space];
    const lin = c.map(rgb.lin);
    const t = rgb.m.map(r => r[0] * lin[0] + r[1] * lin[1] + r[2] * lin[2]);
    xyz = rgb.d50 ? d50ToD65(t) : t;
  }
  const [x, y, z] = xyz;
  return fromLinear([
    3.2409699419045226 * x - 1.537383177570094 * y - 0.4986107602930034 * z,
    -0.9692436362808796 * x + 1.8759675015077202 * y + 0.04155505740717559 * z,
    0.05563007969699366 * x - 0.20397695888897652 * y + 1.0569715142428786 * z,
  ]);
}

/** @param {number} c chroma, never below 0 @param {number} h degrees @returns {[number, number]} */
const polar = (c, h) => [
  c * Math.cos((h * Math.PI) / 180),
  c * Math.sin((h * Math.PI) / 180),
];

/**
 * The opacity of a CSS color, 0 to 1: the alpha of an 8- or 4-digit hex,
 * `rgba()`/`hsla()`, or a `/ alpha` part; 0 for `transparent`; 1 otherwise.
 * @param {unknown} value
 * @returns {number}
 */
/**
 * Two bare color words as the fixed 0.7.17 editor reads a light/dark pair:
 * exactly two words joined by one comma, slash, or the words `light` and
 * `dark` as labels. This is deliberately narrower than a comma-splitting
 * input rule: functions, spaces inside either half, extra commas, and
 * unlabeled words that are not a pair stay part of the value.
 * Astryx 0.7.17 api/theme-edit/_normal.mjs colorPair.
 * @param {string} value
 * @returns {{light: string, dark: string} | null}
 */
export function editorColorPair(value) {
  const pair = /^\s*([a-z0-9#]+)\s*(?:,|\/)\s*([a-z0-9#]+)\s*$/i.exec(value) ??
    /^\s*light\s*:\s*([a-z0-9#]+)\s*;?\s*dark\s*:\s*([a-z0-9#]+)\s*;?\s*$/i.exec(value) ??
    (m => m && [m[0], m[2], m[1]])(/^\s*dark\s*:\s*([a-z0-9#]+)\s*;?\s*light\s*:\s*([a-z0-9#]+)\s*;?\s*$/i.exec(value));
  if (!pair) return null;
  const light = pair[1];
  const dark = pair[2];
  return light === dark ? null : {light, dark};
}

/** A fixed opaque color as palette generation can read one, or null. */
export function editorFixedOpaqueColor(value) {
  const color = readColor(String(value ?? '').trim());
  return color && color.alpha >= 1 ? color : null;
}

export function alphaOf(value) {
  const s = String(value ?? '').trim();
  if (/^transparent$/i.test(s)) return 0;
  const read = readColor(s);
  if (read) return read.alpha;
  const h = /^#([0-9a-f]{4}|[0-9a-f]{8})$/i.exec(s);
  if (h) {
    const a = h[1].length === 4 ? h[1][3].repeat(2) : h[1].slice(6);
    return parseInt(a, 16) / 255;
  }
  const slash = /\/\s*(-?[\d.]+)(%?)\s*\)$/.exec(s);
  const comma = /^(?:rgba|hsla)\((?:[^,]*,){3}\s*(-?[\d.]+)(%?)\s*\)$/i.exec(s);
  const m = slash ?? comma;
  if (!m) return 1;
  const n = Number(m[1]) / (m[2] ? 100 : 1);
  return Math.max(0, Math.min(1, n));
}

/** The color-mix() spaces this reader mixes in. */
const MIX_SPACES = ['srgb', 'srgb-linear', 'xyz', 'xyz-d65', 'oklab', 'oklch'];

/** An sRGB channel (0..255) in linear light. @param {number} c */
const srgbToLinear = c => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const toLinear = srgbToLinear;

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

/**
 * One side of a color-mix(): the color, and the share written before or
 * after it at the top level (null when none). A percentage inside the
 * color (`hsl(0 100% 50%) 30%`) is the color's own.
 * @param {string} side
 * @returns {{color: string, pct: number | null}}
 */
function mixSide(side) {
  const words = splitTop(side.trim(), ' ');
  // Any CSS percentage: an exponent or a sign (5e1%, +50%), or math that
  // gives one percentage (calc(50%)).
  const share = (/** @type {string | undefined} */ w) => {
    if (w == null) return null;
    const plain = /^calc\(\s*(.*?)\s*\)$/i.exec(w)?.[1] ?? w;
    const n = cssNumber(plain);
    if (n) return n.unit === '%' ? n.value : null;
    // Math of two terms that gives a percentage: percentages added or
    // taken away (`25% + 25%`), a percentage scaled by a number
    // (`50% * 1`, `100% / 2`).
    const m = /^(\S+)\s*([*/+-])\s*(\S+)$/.exec(plain);
    if (!m) return null;
    const [a, b] = [cssNumber(m[1]), cssNumber(m[3])];
    if (!a || !b) return null;
    const pct = (/** @type {{unit: string}} */ x) => x.unit === '%';
    const plainNum = (/** @type {{unit: string}} */ x) => x.unit === '';
    const r =
      m[2] === '+' || m[2] === '-'
        ? pct(a) && pct(b)
          ? m[2] === '+'
            ? a.value + b.value
            : a.value - b.value
          : null
        : m[2] === '*'
          ? pct(a) && plainNum(b)
            ? a.value * b.value
            : plainNum(a) && pct(b)
              ? a.value * b.value
              : null
          : pct(a) && plainNum(b) && b.value !== 0
            ? a.value / b.value
            : null;
    return r != null && Number.isFinite(r) ? r : null;
  };
  if (words.length < 2) return {color: side.trim(), pct: null};
  const last = share(words.at(-1));
  if (last != null) return {color: words.slice(0, -1).join(' '), pct: last};
  const first = share(words[0]);
  if (first != null) return {color: words.slice(1).join(' '), pct: first};
  return {color: side.trim(), pct: null};
}

/**
 * The fixed color a color-mix() of two fixed colors gives, as CSS Color 5
 * mixes them (shares that do not add up to 100% are scaled, and a total
 * under 100% makes the result see-through), or null when it is not one: a
 * color with no fixed value, a space this reader does not mix in, or
 * shares that add up to 0.
 * @param {string} inner the arguments
 * @param {boolean} [approx] mix a space this reader does not mix in as
 *   OKLab, for a suggestion only
 * @returns {{rgb: Rgb, alpha: number} | null}
 */
function mixColor(inner, approx = false) {
  const args = splitTop(inner, ',').map(x => x.trim());
  if (args.length !== 3) return null;
  const sp =
    /^in\s+([a-z0-9-]+)(?:\s+(shorter|longer|increasing|decreasing)\s+hue)?$/i.exec(
      args[0],
    );
  const space = sp?.[1].toLowerCase() ?? '';
  if (!MIX_SPACES.includes(space) && !approx) return null;
  const hueWay = (sp?.[2] ?? 'shorter').toLowerCase();
  const mixIn = MIX_SPACES.includes(space) ? space : 'oklab';
  const sides = args.slice(1).map(a => {
    const {color, pct} = mixSide(a);
    return {read: readColor(color), pct};
  });
  // A share is 0% to 100%; past that the mix is no color at all.
  if (sides.some(x => x.pct != null && (x.pct < 0 || x.pct > 100))) return null;
  if (sides.some(x => !x.read)) return null;
  let [p1, p2] = sides.map(x => x.pct);
  if (p1 == null && p2 == null) [p1, p2] = [50, 50];
  else if (p1 == null) p1 = 100 - /** @type {number} */ (p2);
  else if (p2 == null) p2 = 100 - p1;
  const total = /** @type {number} */ (p1) + /** @type {number} */ (p2);
  if (!(total > 0)) return null;
  const w2 = /** @type {number} */ (p2) / total;
  const w1 = 1 - w2;
  const [a, b] = sides.map(
    x => /** @type {{rgb: Rgb, alpha: number}} */ (x.read),
  );
  /** @param {Rgb} rgb @returns {number[]} */
  const into = rgb => {
    if (mixIn === 'srgb') return rgb.map(c => c / 255);
    const lin = rgb.map(toLinear);
    if (mixIn === 'srgb-linear') return lin;
    if (mixIn === 'xyz' || mixIn === 'xyz-d65')
      return [
        0.41239079926595934 * lin[0] +
          0.357584339383878 * lin[1] +
          0.1804807884018343 * lin[2],
        0.21263900587151027 * lin[0] +
          0.715168678767756 * lin[1] +
          0.07219231536073371 * lin[2],
        0.01933081871559182 * lin[0] +
          0.11919477979462598 * lin[1] +
          0.9505321522496607 * lin[2],
      ];
    const lab = linearToOklab(lin);
    if (mixIn === 'oklab') return lab;
    const c = Math.hypot(lab[1], lab[2]);
    return [
      lab[0],
      c,
      c < 1e-6 ? NaN : (Math.atan2(lab[2], lab[1]) * 180) / Math.PI,
    ];
  };
  /** @param {number[]} v @returns {Rgb} */
  const back = v => {
    if (mixIn === 'srgb')
      return /** @type {Rgb} */ (v.map(c => clamp(c, 0, 1) * 255));
    if (mixIn === 'srgb-linear') return fromLinear(v);
    if (mixIn === 'xyz' || mixIn === 'xyz-d65')
      return colorSpaceToRgb('xyz-d65', v);
    if (mixIn === 'oklab') return oklabToRgb(v[0], v[1], v[2]);
    const h = (v[2] * Math.PI) / 180;
    return oklabToRgb(v[0], v[1] * Math.cos(h), v[1] * Math.sin(h));
  };
  const x = into(a.rgb);
  const y = into(b.rgb);
  // Premultiplied by alpha, as CSS mixes; a missing hue takes the other's.
  const alpha = a.alpha * w1 + b.alpha * w2;
  const out = x.map((_, i) => {
    if (mixIn === 'oklch' && i === 2) {
      let h1 = Number.isNaN(x[2]) ? y[2] : x[2];
      let h2 = Number.isNaN(y[2]) ? x[2] : y[2];
      if (Number.isNaN(h1)) return 0;
      const d = h2 - h1;
      if (hueWay === 'shorter' && Math.abs(d) > 180) h2 += d > 0 ? -360 : 360;
      if (hueWay === 'longer' && Math.abs(d) < 180 && d !== 0)
        h2 += d > 0 ? -360 : 360;
      if (hueWay === 'increasing' && h2 < h1) h2 += 360;
      if (hueWay === 'decreasing' && h2 > h1) h2 -= 360;
      return h1 * w1 + h2 * w2;
    }
    const mixed = x[i] * a.alpha * w1 + y[i] * b.alpha * w2;
    return alpha > 0 ? mixed / alpha : 0;
  });
  return {rgb: back(out), alpha: alpha * Math.min(1, total / 100)};
}

/** The channel keywords of each relative color function, in order. */
const RELATIVE_CHANNELS = wordTable(
  /** @type {Record<string, string>} */ ({
    rgb: 'r g b',
    rgba: 'r g b',
    hsl: 'h s l',
    hsla: 'h s l',
    hwb: 'h w b',
    lab: 'l a b',
    lch: 'l c h',
    oklab: 'l a b',
    oklch: 'l c h',
  }),
);

/**
 * A fixed CSS color read as CSS Color 4 reads it: hues wrap, saturation,
 * whiteness, blackness and lightness clamp to their range, and chroma
 * never goes below 0. Null for a value with no fixed color or with a
 * malformed function body.
 * @param {string} s trimmed
 * @returns {{rgb: Rgb, alpha: number} | null}
 */
export function readColor(s) {
  const m = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(s);
  if (m) {
    let h = m[1];
    if (h.length <= 4) h = [...h].map(c => c + c).join('');
    const n = parseInt(h.slice(0, 6), 16);
    return {
      rgb: [(n >> 16) & 255, (n >> 8) & 255, n & 255],
      alpha: h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1,
    };
  }
  const namedKey = s.toLowerCase();
  const named = Object.hasOwn(NAMED, namedKey) ? NAMED[namedKey] : undefined;
  if (named) return readColor(named);
  const fn = /^([a-z-]+)\((.*)\)$/i.exec(s);
  if (fn && fn[1].toLowerCase() === 'color-mix') return mixColor(fn[2]);
  if (fn) {
    const name = fn[1].toLowerCase();
    // The same color in both modes is that color.
    if (name === 'light-dark') {
      const halves = splitTop(fn[2], ',').map(x => x.trim());
      const [a, b] = halves.map(x => readColor(x));
      return halves.length === 2 &&
        a &&
        b &&
        hex(a.rgb) === hex(b.rgb) &&
        a.alpha === b.alpha
        ? a
        : null;
    }
    // A relative color that keeps every channel as it is (rgb(from red r g
    // b)) is its origin color.
    const rel =
      /^from\s+(.+?)\s+([a-z]+)\s+([a-z]+)\s+([a-z]+)(?:\s*\/\s*([a-z]+))?$/i.exec(
        fn[2].trim(),
      );
    const keep = RELATIVE_CHANNELS[name];
    if (rel && keep) {
      const kept =
        [rel[2], rel[3], rel[4]].map(x => x.toLowerCase()).join(' ') === keep &&
        (rel[5] == null || rel[5].toLowerCase() === 'alpha');
      return kept ? readColor(rel[1]) : null;
    }
  }
  if (!fn || !FIXED.test(fn[1])) return null;
  const name = fn[1].toLowerCase();
  if (name === 'color') {
    const cm = /^\s*([a-z0-9-]+)\s+(.*)$/i.exec(fn[2]);
    const space = cm?.[1].toLowerCase() ?? '';
    if (!cm || !COLOR_SPACES.includes(space)) return null;
    const a = args('color', cm[2]);
    if (!a || a.channels.some(c => c.unit && c.unit !== '%')) return null;
    return {
      rgb: colorSpaceToRgb(
        space,
        a.channels.map(c => amount(c, 1)),
      ),
      alpha: a.alpha,
    };
  }
  const a = args(name, fn[2]);
  if (!a) return null;
  const [x, y, z] = a.channels;
  /** @type {Rgb} */
  let rgb;
  switch (name) {
    case 'rgb':
    case 'rgba':
      rgb = [amount(x, 255), amount(y, 255), amount(z, 255)];
      break;
    case 'hsl':
    case 'hsla':
      rgb = hslToRgb(
        degrees(x),
        clamp(amount(y, 100) / 100, 0, 1),
        clamp(amount(z, 100) / 100, 0, 1),
      );
      break;
    case 'hwb': {
      const w = clamp(amount(y, 100) / 100, 0, 1);
      const b = clamp(amount(z, 100) / 100, 0, 1);
      if (w + b >= 1) {
        const g = (w / (w + b)) * 255;
        rgb = [g, g, g];
      } else
        rgb = /** @type {Rgb} */ (
          hslToRgb(degrees(x), 1, 0.5).map(
            c => (c / 255) * (1 - w - b) * 255 + w * 255,
          )
        );
      break;
    }
    case 'lab':
      rgb = labToRgb(
        clamp(amount(x, 100), 0, 100),
        amount(y, 125),
        amount(z, 125),
      );
      break;
    case 'lch':
      rgb = labToRgb(
        clamp(amount(x, 100), 0, 100),
        ...polar(Math.max(0, amount(y, 150)), degrees(z)),
      );
      break;
    case 'oklab':
      rgb = oklabToRgb(
        clamp(amount(x, 1), 0, 1),
        amount(y, 0.4),
        amount(z, 0.4),
      );
      break;
    default:
      rgb = oklabToRgb(
        clamp(amount(x, 1), 0, 1),
        ...polar(Math.max(0, amount(y, 0.4)), degrees(z)),
      );
  }
  return {rgb, alpha: a.alpha};
}

const CSS_WIDE = [
  'inherit',
  'initial',
  'unset',
  'revert',
  'revert-layer',
];

/** Color keywords that are valid colors but have no fixed value. */
const KEYWORDS = ['transparent', 'currentcolor', ...CSS_WIDE];

/** CSS system colors: valid, but they follow the user's device. */
const SYSTEM = [
  'accentcolor',
  'accentcolortext',
  'activetext',
  'buttonborder',
  'buttonface',
  'buttontext',
  'canvas',
  'canvastext',
  'field',
  'fieldtext',
  'graytext',
  'highlight',
  'highlighttext',
  'linktext',
  'mark',
  'marktext',
  'selecteditem',
  'selecteditemtext',
  'visitedtext',
];

/** The CSS color functions. */
const FUNCTIONS =
  /^(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark)\(.+\)$/i;

/**
 * The modern CSS reading of a legacy color whose commas CSS does not take
 * as written: `hsl(0, 100, 50)` — its percents missing their `%`, which only
 * the space syntax reads — is `hsl(0 100 50)`. The reading is exact (the two
 * spellings are one run of tokens), so the reference CLI offers it as a
 * do-this-instead repair. Ported from the reference CLI 0.7.17
 * `colorAsCssReads` (api/theme-edit/_color.mjs).
 * @param {string} value
 * @returns {string | null}
 */
export function colorAsCssReads(value) {
  const s = String(value ?? '').trim();
  const fn = /^(rgba?|hsla?)\((.*)\)$/i.exec(s);
  if (!fn || !fn[2].includes(',') || readColor(s)) return null;
  const parts = fn[2].split(',').map(x => x.trim());
  if (parts.length !== 3 && parts.length !== 4) return null;
  const name = fn[1].toLowerCase().replace(/a$/, '');
  const modern = `${name}(${parts.slice(0, 3).join(' ')}${parts[3] ? ` / ${parts[3]}` : ''})`;
  return readColor(modern) ? modern : null;
}

/**
 * The edit distance between `a` and `b` when it is at most `max`, or
 * `max + 1` when it is more, two adjacent letters swapped costing one edit
 * (`grsy` is one edit from `gray`). Banded after the reference CLI's
 * levenshtein distanceWithin (foundation/text/levenshtein.mjs).
 * @param {string} a @param {string} b @param {number} max
 * @returns {number}
 */
export function typoDistance(a, b, max) {
  const over = max + 1;
  if (Math.abs(a.length - b.length) > max) return over;
  let before = new Array(b.length + 1).fill(over);
  let previous = new Array(b.length + 1).fill(over);
  let current = new Array(b.length + 1).fill(over);
  for (let j = 0; j <= Math.min(b.length, max); j++) previous[j] = j;
  for (let i = 1; i <= a.length; i++) {
    current.fill(over);
    const from = Math.max(1, i - max);
    const to = Math.min(b.length, i + max);
    if (i <= max) current[0] = i;
    let rowMin = current[0];
    for (let j = from; j <= to; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(
        previous[j - 1] + cost,
        previous[j] + 1,
        current[j - 1] + 1,
      );
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        value = Math.min(value, before[j - 2] + 1);
      }
      current[j] = value;
      if (value < rowMin) rowMin = value;
    }
    if (rowMin >= over) return over;
    [before, previous, current] = [previous, current, before];
  }
  return Math.min(previous[b.length], over);
}

/**
 * The comma-color conversion the reference CLI's repair vetting keeps, as
 * it keeps only exact readings of the typed value: a conversion of rgb() or
 * hsl() reads back token for token, while rgba() and hsla() convert to a
 * differently named function whose first token is no longer the typed one —
 * so `hsl(0, 100, 50)` is offered `hsl(0 100 50)` but `hsla(0, 100, 50, 0.5)`
 * is offered nothing.
 * @param {string} value
 * @returns {string | null}
 */
function exactColorRepair(value) {
  const read = colorAsCssReads(value);
  if (!read) return null;
  return /^\s*(?:rgb|hsl)\(/i.test(String(value)) ? read : null;
}

/**
 * The edits a typo of a typed word may hold: none for a word under four
 * letters, one for a word of five letters or fewer, two for a longer one.
 * Ported from the reference CLI's typoLimit.
 * @param {string} word
 * @returns {number}
 */
export const typoLimit = word => {
  const n = String(word).trim().replace(/^-+/, '').length;
  return n < 4 ? 0 : n <= 5 ? 1 : 2;
};

/**
 * Whether `word` is within the typo limit of `typed` (two letters swapped
 * count as one edit, as typed: flxe is flex). Ported from the reference
 * CLI's typoNear (api/theme-edit/_normal.mjs).
 * @param {string} typed
 * @param {string} word
 */
export function typoNear(typed, word) {
  const t = String(typed).trim().toLowerCase();
  const limit = typoLimit(t);
  return typoDistance(t, String(word).trim().toLowerCase(), limit) <= limit;
}

/**
 * Whether a typed word is a typo of a word: both words of four letters or
 * more, within one edit for a typed word of five letters or fewer and two
 * for a longer one (`nnone` is none, `normall` normal; `line` is no none).
 * Ported from the reference CLI's typoOf (api/theme-edit/_normal.mjs).
 * @param {string} typed
 * @param {string} word
 */
export function typoOf(typed, word) {
  const t = String(typed).trim().toLowerCase();
  const w = String(word).trim().toLowerCase();
  return (
    /^[a-z][a-z-]{3,}$/.test(t) && /^[a-z][a-z-]{3,}$/.test(w) && typoNear(t, w)
  );
}

/**
 * The color a value typed as one most likely meant: a comma rgb() or hsl()
 * CSS does not take as written, in the syntax CSS reads its channels in,
 * else the CSS color name nearest a word; null when none is near. Ported
 * from the reference CLI 0.7.17 `nearestColorName` (api/theme-edit/_check.mjs),
 * bounded by what its own repair vetting offers end to end: the typo reading
 * the vetting applies requires both the typed word and the color to be at
 * least four letters (`typoOf` in api/theme-edit/_normal.mjs), so `reed` is
 * not offered `red` while `gren` is offered `green`.
 * @param {string} value
 * @returns {string | null}
 */
export function nearestColorName(value) {
  const text = String(value ?? '').trim().toLowerCase();
  const asRead = exactColorRepair(text);
  if (asRead) return asRead;
  if (!/^[a-z]+$/.test(text) || text.length > 64) return null;
  const limit = typoLimit(text);
  const found = Object.keys(NAMED)
    .filter(name => name.length > 2)
    .map(name => [name, typoDistance(text, name, limit)])
    .filter(([, distance]) => distance <= limit && distance > 0)
    .sort((a, b) => a[1] - b[1]);
  const best = found[0]?.[0] ?? null;
  // The vetting reads a typo back to the typed word only when both words
  // are four letters or more, so a shorter color is never offered.
  return best && /^[a-z][a-z-]{3,}$/.test(best) && /^[a-z][a-z-]{3,}$/.test(text) ? best : null;
}

function paletteSeedIssue(value) {
  const s = String(value ?? '').trim();
  const read = readColor(s);
  if (read && read.alpha >= 1) return null;
  if (read) {
    return {
      kind: 'translucent',
      message: `is ${Math.round(read.alpha * 1000) / 1000 >= 1 ? 'not fully opaque' : `see-through (opacity ${Math.round(read.alpha * 1000) / 1000})`}, and a color needs to be opaque to generate shades from`,
      opaque: hex(read.rgb),
    };
  }
  const lower = s.toLowerCase();
  if (SYSTEM.includes(lower)) {
    return {
      kind: 'system',
      message: "is a system color: it follows the user's device, so no shades can be generated from it. Give a fixed color",
    };
  }
  const fn = /^([a-z-]+)\((.*)\)$/i.exec(s);
  if (fn && fn[1].toLowerCase() === 'color') {
    const space = /^\s*([a-z0-9-]+)\s/i.exec(fn[2])?.[1].toLowerCase();
    if (space && !COLOR_SPACES.includes(space) && !/var\(|calc\(|\bfrom\b/i.test(fn[2])) {
      return {
        kind: 'space',
        message: `uses the ${space} color space, and color() is read in ${COLOR_SPACES.join(', ')} only`,
      };
    }
  }
  if (fn && FIXED.test(fn[1]) && !/var\(|calc\(|env\(|\bfrom\b/i.test(fn[2])) {
    return {kind: 'malformed', message: 'is not a valid CSS color'};
  }
  if (fn && fn[1].toLowerCase() === 'color-mix' && !/var\(|env\(/i.test(fn[2])) {
    const [space, ...sides] = splitTop(fn[2], ',').map(x => x.trim());
    const parts = sides.map(mixSide);
    if (parts.some(x => x.pct != null && (x.pct < 0 || x.pct > 100))) {
      const near = mixColor([
        space,
        ...parts.map(x => x.pct == null ? x.color : `${x.color} ${Math.max(0, Math.min(100, x.pct))}%`),
      ].join(', '));
      return {
        kind: 'malformed',
        message: 'has a color-mix() share outside 0% to 100%, which CSS does not take',
        ...(near ? {opaque: hex(near.rgb)} : {}),
      };
    }
    const near = mixColor(fn[2], true);
    return {
      kind: 'unfixed',
      message: `is a color-mix() this editor does not work out (it mixes in ${MIX_SPACES.join(', ')}, from colors with fixed values)${near ? `; mixed in oklab it is about ${hex(near.rgb)}` : ''}: give the mixed color itself`,
      ...(near ? {opaque: hex(near.rgb)} : {}),
    };
  }
  const rel = fn && /^from\s+(.+?)\s+\S+\s+\S+\s+\S+(\s*\/.*)?$/i.exec(fn[2].trim());
  if (rel && !/var\(|env\(/i.test(fn?.[2] ?? '')) {
    const origin = readColor(rel[1]);
    return {
      kind: 'unfixed',
      message: `is a relative color that changes its channels, which this editor does not work out${origin ? ` (it starts from ${hex(origin.rgb)})` : ''}: give the color itself`,
      ...(origin ? {opaque: hex(origin.rgb)} : {}),
    };
  }
  if (isColorValue(s)) {
    return {
      kind: 'unfixed',
      message: 'has no fixed color, so no shades can be generated from it',
    };
  }
  return {kind: 'unknown', message: 'is not a CSS color'};
}

/** The seed color the fixed editor would offer for a refused value, if any. */
export function paletteSeedRepair(value) {
  const v = String(value ?? '').trim();
  const problem = paletteSeedIssue(v);
  if (!problem) return null;
  const cleaned = v
    .replace(/^var\(\s*--[a-z0-9-]+\s*,\s*(.+)\)$/i, '$1')
    .replace(/^(["'])(.*)\1$/, '$2')
    .replace(/\s*!important\s*$/i, '')
    .replace(/;+\s*$/, '')
    .trim()
    .replace(/^0x([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i, '#$1')
    .replace(/^([0-9a-f]{3}|[0-9a-f]{6})$/i, '#$1');
  const words = v.toLowerCase().split(/[\s,-]+/).filter(Boolean);
  const joined = words.join('');
  const scaled = words.some(w => /\d/.test(w)) || /^[{]/.test(v);
  const named = scaled || /^(?:not|no|none|false|never)\b/i.test(v)
    ? []
    : words.length > 1 && Object.hasOwn(NAMED, joined)
      ? [joined]
      : words.flatMap(w => Object.hasOwn(NAMED, w)
          ? [w]
          : Object.keys(NAMED).filter(n => n.length >= 3 && w.startsWith(n) && Object.hasOwn(NAMED, w.slice(n.length))).slice(0, 1));
  const near = problem.kind === 'unknown'
    ? /^#?[0-9a-f]{4,8}$/i.test(v)
      ? []
      : named.length
        ? named.slice(0, 1)
        : scaled
          ? []
          : [nearestColorName(v.toLowerCase())].filter(Boolean)
    : [];
  const lightHalf = /^light-dark\(\s*([^,]+?)\s*,/i.exec(cleaned)?.[1] ?? null;
  return problem.opaque ??
    (cleaned !== v && !paletteSeedIssue(cleaned) ? cleaned
      : lightHalf && !paletteSeedIssue(lightHalf) ? lightHalf
        : near[0]) ??
    null;
}

/**
 * Why a palette seed is refused, in the fixed editor's words, including the
 * fixed color form guidance the refusal adds for unknown or malformed input.
 */
export function paletteSeedProblem(value) {
  const problem = paletteSeedIssue(value);
  if (!problem) return null;
  return `${problem.message}.${problem.kind === 'unknown' || problem.kind === 'malformed' ? ' Give a hex, a color name, or an rgb(), hsl(), hwb(), lab(), lch(), oklab(), oklch() or color() color.' : ''}`;
}

/**
 * A value that is one var() of a custom property and nothing else, with
 * any spaces inside its brackets as CSS reads them (`var( --x )`).
 */
const LONE_VAR = /^var\(\s*--[a-z0-9-]+\s*\)$/i;

/** A var() of a custom property with a fallback: the fallback, captured. */
const VAR_FALLBACK = /^var\(\s*--[a-z0-9-]+\s*,\s*(.+)\)$/i;

/**
 * Whether a value is one CSS color: a hex, a color function, a named or
 * system color, a color keyword, or a variable. A function with plain
 * numbers must be well formed; one with `var()`, `calc()`, `env()` or a
 * relative color is taken as written.
 * @param {unknown} v
 * @returns {boolean}
 */
export const isColorValue = v => {
  const s = String(v).trim();
  const fn = /^([a-z-]+)\((.*)\)$/i.exec(s);
  if (fn && FIXED.test(fn[1]) && !/var\(|calc\(|env\(|\bfrom\b/i.test(fn[2]))
    return (
      readColor(s) != null ||
      (fn[1].toLowerCase() === 'color' &&
        !COLOR_SPACES.includes(
          /^\s*([a-z0-9-]+)\s/i.exec(fn[2])?.[1].toLowerCase() ?? '',
        ) &&
        /^\s*[a-z0-9-]+(\s+\S+){3}(\s*\/\s*\S+)?\s*$/i.test(fn[2]))
    );
  return (
    /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(s) ||
    FUNCTIONS.test(s) ||
    LONE_VAR.test(s) ||
    // A variable with a color to fall back to.
    (VAR_FALLBACK.test(s) &&
      isColorValue(VAR_FALLBACK.exec(s)?.[1])) ||
    Object.hasOwn(NAMED, s.toLowerCase()) ||
    KEYWORDS.includes(s.toLowerCase()) ||
    SYSTEM.includes(s.toLowerCase())
  );
};

function directColorProblem(text, allowWide, {deferVarFallbacks = false} = {}) {
  const value = text.trim();
  const name = value.toLowerCase();
  if (CSS_WIDE.includes(name)) return allowWide ? null : 'a CSS-wide keyword cannot be used as a color';
  // Astryx 0.7.17 reads the substring `gradient` anywhere in the value —
  // lowercase only, an exact /gradient/ test — so a gradient layer deep in
  // a list (`url(x.png), linear-gradient(...)`), a var() fallback or a
  // prefixed `-webkit-linear-gradient` all read as one, while `Gradient(`
  // capitalized does not.
  if (/gradient/.test(value)) {
    return 'gradients go in background';
  }
  const fn = /^([a-z-]+)\((.*)\)$/i.exec(value);
  const colorFn = fn?.[1].toLowerCase();
  const body = fn?.[2] ?? '';
  if (colorFn === 'var' || colorFn === 'light-dark' || colorFn === 'color-mix') {
    const parts = splitTop(body, ',').map(part => part.trim());
    if (colorFn === 'var') {
      if (!/^--[-\w\u0080-\uFFFF]+$/.test(parts[0])) return 'var() needs a custom property name';
      if (parts.length === 1 || deferVarFallbacks) return null;
      const fallback = parts.slice(1).join(', ').trim();
      if (!fallback) return 'var() has an empty color fallback';
      const problem = directColorProblem(fallback, false, {deferVarFallbacks});
      return problem ? `the var() fallback ${JSON.stringify(fallback)} is not a color (${problem})` : null;
    }
    if (colorFn === 'light-dark') {
      if (parts.length !== 2) return 'light-dark() needs a light and a dark color';
      return parts.map(part => directColorProblem(part, false, {deferVarFallbacks})).find(Boolean) ?? null;
    }
    const [space, ...args] = parts;
    if (!/^in\s+[a-z][\w-]*(?:\s+(?:shorter|longer|increasing|decreasing)\s+hue)?$/i.test(space) || args.length !== 2) {
      return 'color-mix() needs a color space and two colors';
    }
    const colors = args.map(mixSide);
    if (colors.some(({pct}) => pct != null && (pct < 0 || pct > 100))) return 'color-mix() shares must be from 0% to 100%';
    if (colors.every(({pct}) => pct === 0)) return 'color-mix() needs a nonzero share';
    return colors.map(({color}) => directColorProblem(color, false, {deferVarFallbacks})).find(Boolean) ?? null;
  }
  if (colorFn === 'color' && !/(?:var|env|calc)\(|\bfrom\b/i.test(body)) {
    const space = /^\s*([a-z0-9-]+)\s/i.exec(body)?.[1].toLowerCase();
    if (space && !COLOR_SPACES.includes(space)) return `color() does not recognize ${space}`;
  }
  // Astryx 0.7.17 isFixedColor: a plain fixed color is read by the color
  // reader, while one whose channels hold calc/math or a variable must
  // still match css-tree's <color> type. This catches a length used as a
  // channel (rgb(calc(255px) 0 0)) without rejecting var() channels, which
  // css-tree deliberately cannot disprove.
  if (
    colorFn && FIXED.test(colorFn) && !/\bfrom\b/i.test(body) &&
    /\b(?:var|env|calc|min|max|clamp|round|mod|rem|abs|sign|pow|sqrt|hypot|log|exp|sin|cos|tan|asin|acos|atan|atan2)\(/i.test(body) &&
    matchCssColorType(value) === false
  ) {
    return 'it is not a CSS color';
  }
  return isColorValue(value) ? null : 'it is not a CSS color';
}

const WHOLE_VAR_FALLBACK = /^var\(\s*(--(?:[\w-]|[^\x00-\x7F])+)\s*(,[\s\S]*)?\)$/i;

/**
 * The bad-fallback problem of a color token value that is one var() with
 * a fallback, as Astryx 0.7.17 checkTypedValue's recursion reports it:
 * the fallback is checked as a color value of the token itself, a nested
 * whole var() of another kind by its kind. Bounded: color functions and
 * var() uses inside larger fallback text are accepted unchecked.
 */
function colorVarFallbackProblem(property, wholeText, fallbackPart, tokenTypes, depth = 0) {
  if (depth >= 8) return null;
  const fallback = fallbackPart.slice(1).trim();
  if (!fallback) {
    return `${property} is a color; "${wholeText}" has an empty fallback, which leaves it with no value when the variable is unset.`;
  }
  const nested = WHOLE_VAR_FALLBACK.exec(fallback);
  if (nested) {
    const nestedType = tokenTypes?.[nested[1]];
    if (nestedType && nestedType !== 'color') {
      return `${property} is a color; ${nested[1]} is a ${nestedType}.`;
    }
    return nested[2] != null
      ? colorVarFallbackProblem(property, fallback, nested[2], tokenTypes, depth + 1)
      : null;
  }
  if (/\bvar\(/i.test(fallback)) return null;
  if (!isColorValue(fallback) && !/^light-dark\(/i.test(fallback)) {
    return `${property} is a color; "${fallback}" is not one.`;
  }
  return null;
}


/** The index of the parenthesis that closes the one at `open`, or -1. */
function matchingParen(text, open) {
  let depth = 0;
  for (let index = open; index < text.length; index++) {
    if (text[index] === '(') depth++;
    else if (text[index] === ')') {
      depth--;
      if (depth === 0) return index;
    }
  }
  return -1;
}

/** The functions open at `at`, innermost first. */
function colorEnclosingFunctions(text, at) {
  const open = [];
  for (let index = 0; index < at; index++) {
    if (text[index] === '(') open.push(/([a-z-]*)$/i.exec(text.slice(0, index))?.[1] ?? '');
    else if (text[index] === ')') open.pop();
  }
  return open.reverse();
}

/** Top-level var() references in a color value, with exact offsets. */
function colorVarReferences(value) {
  const out = [];
  for (const match of String(value).matchAll(/\bvar\(/gi)) {
    const open = match.index + match[0].length - 1;
    const close = matchingParen(String(value), open);
    if (close >= 0) out.push({text: String(value).slice(match.index, close + 1), at: match.index, end: close + 1});
  }
  return out.filter((reference, index) => !out.some((other, otherIndex) =>
    otherIndex < index && other.at < reference.at && other.end >= reference.end,
  ));
}

/**
 * Fallbacks of var() calls inside a color value that is not one var()
 * alone, with the functions around each call (Astryx 0.7.17
 * innerVarFallbacks). A whole-value var() is outside this check: the fixed
 * property editor cannot disprove what its variable holds.
 */
function innerColorVarFallbacks(value) {
  const text = String(value).trim();
  if (/^var\(/i.test(text) && matchingParen(text, 3) === text.length - 1) return [];
  const out = [];
  for (const match of text.matchAll(/\bvar\(/gi)) {
    const open = match.index + match[0].length - 1;
    const close = matchingParen(text, open);
    if (close < 0) break;
    const inner = text.slice(open + 1, close);
    let depth = 0;
    for (let index = 0; index < inner.length; index++) {
      const character = inner[index];
      if (character === '(') depth++;
      else if (character === ')') depth--;
      else if (character === ',' && depth === 0) {
        out.push({
          fallback: inner.slice(index + 1).trim(),
          within: colorEnclosingFunctions(text, match.index),
        });
        break;
      }
    }
  }
  return out;
}


/** Set-input copy debris normalization shared with value validation. */
function normalizeColorInput(value) {
  let out = String(value).trim();
  let declarationQuote = null;
  for (let index = 0; index < out.length; index++) {
    const character = out[index];
    if (declarationQuote) {
      if (character === '\\') index++;
      else if (character === declarationQuote) declarationQuote = null;
      continue;
    }
    if (character === '"' || character === "'") declarationQuote = character;
    else if (character === ';' &&
        /^\s*[a-z-]+\s*:/i.test(out.slice(index + 1)) &&
        !/^\s*(?:light|dark)\s*:/i.test(out.slice(index + 1))) {
      out = out.slice(0, index);
      break;
    }
  }
  out = out.replace(/^[=:]\s*/, '').replace(/\s*,+\s*$/, '');
  const scan = text => {
    const quotes = {'"': 0, "'": 0};
    let open = 0;
    let close = 0;
    let quote = null;
    for (let index = 0; index < text.length; index++) {
      const character = text[index];
      if (character === '\\') {
        index++;
        continue;
      }
      if (quote) {
        if (character === quote) {
          quote = null;
          quotes[character]++;
        }
        continue;
      }
      if (character === '"' || character === "'") {
        quote = character;
        quotes[character]++;
      } else if (character === '(') open++;
      else if (character === ')') close++;
    }
    return {quotes, open, close};
  };
  for (const mark of ['"', "'"]) {
    if (scan(out).quotes[mark] % 2 === 1) {
      if (out.endsWith(mark) && !out.endsWith(`\\${mark}`)) out = out.slice(0, -1);
      else if (out.startsWith(mark)) out = out.slice(1);
    }
  }
  const counts = scan(out);
  if (counts.close > counts.open && out.endsWith(')')) out = out.slice(0, -1);
  return out.trim();
}

const colorKindExamples = {
  color: '#1f2937', size: '6px', number: '1.4', time: '150ms',
  easing: 'cubic-bezier(0.2, 0, 0, 1)', font: 'Inter, sans-serif',
  shadow: '0 2px 4px rgb(0 0 0 / 0.2)',
};

/**
 * The repair Astryx 0.7.17's meant() cascade finds for a color token's
 * refused typed value: the first value the input may have meant (copy
 * debris off, quotes off, a var() fallback, the comma syntax as CSS reads
 * it) that the color verdict itself takes, kept only when it is an exact
 * reading of what was typed — the vetting the fixed editor's do-this-
 * instead lines survive (api/theme-edit/_check.mjs checkTypedValue).
 */
function colorTokenMeantRepair(token, value, tokenTypes, meantDepth) {
  if (meantDepth >= 4) return null;
  const typed = String(value).trim();
  let meant = null;
  for (const candidate of editorValueMeant('color', value)) {
    if (editorColorValueProblem(token, candidate, {token: true, tokenTypes, meantDepth: meantDepth + 1}) == null) {
      meant = candidate;
      break;
    }
  }
  if (meant == null) return null;
  return editorRepairReads({offered: meant, typed, thing: token}) ? meant : null;
}

/**
 * The repair a part's color property refusal carries for an unsafe typed
 * value: the value with its copy debris off, when what is left is a safe
 * value the color verdict takes and an exact reading of what was typed —
 * the one suggestion the fixed editor's unsafe-value refusal offers, as
 * its vetting keeps it (api/theme-edit/_check.mjs checkOne).
 */
function colorPropertyDebrisRepair(property, value, tokenTypes, meantDepth) {
  if (meantDepth >= 4) return null;
  const typed = String(value).trim();
  const stripped = withoutCopyDebris(typed);
  if (stripped === typed || !editorIsSafeValue(stripped)) return null;
  if (editorColorValueProblem(property, stripped, {token: false, tokenTypes, meantDepth: meantDepth + 1}) != null) return null;
  return editorRepairReads({offered: stripped, typed, thing: property}) ? stripped : null;
}

export function editorColorValueProblem(property, value, {token = false, tokenTypes, normalizeInput = true, meantDepth = 0} = {}) {
  if (normalizeInput) value = normalizeColorInput(value);
  // Astryx 0.7.17 checkSetting, one path for tokens and part properties: a
  // light-dark() written with a slash or a semicolon between its colors is
  // the pair meant, with a comma.
  if (normalizeInput && meantDepth < 8) {
    const near = /^\s*light-dark\(\s*([^,;/()]+?)\s*(?:\s\/\s|\/|;)\s*([^,;/()]+?)\s*\)\s*$/i.exec(value);
    if (near) {
      const fixed = `light-dark(${near[1]}, ${near[2]})`;
      return `"${String(value).trim()}" separates its two colors with something other than a comma; light-dark() takes "light-dark(light, dark)". Use ${JSON.stringify(fixed)}.`;
    }
  }
  // Astryx 0.7.17 checkSetting's label reading: a value labeled with
  // another CSS property's name is that property's, never this setting's;
  // the setting's own name before its value is dropped and the rest is
  // the value checked below.
  if (normalizeInput && meantDepth < 8 && !/content/.test(property)) {
    const label = editorValueLabel(value);
    if (
      label &&
      label.word !== property &&
      !editorOwnLabel(property, label.word) &&
      editorCssProperties().has(label.word) &&
      label.rest.trim()
    ) {
      return `"${value}" is labeled ${label.word}, another property than ${property}; nothing is set from it.`;
    }
    if (
      label &&
      editorOwnLabel(property, label.word) &&
      (label.word !== 'font' || !/\d/.test(label.rest)) &&
      label.rest.replace(/;+\s*$/, '').trim()
    ) {
      value = label.rest.replace(/;+\s*$/, '');
    }
  }
  // Astryx 0.7.17 refuses an unsafe value before any kind or type verdict:
  // on a token checkTypedValue carries the !important note and the meant()
  // cascade's repair; on a part's property checkOne carries neither note
  // nor cascade, only the debris-stripped value when that is one.
  const unsafeTyped = String(value).trim();
  if (!editorIsSafeValue(unsafeTyped) && (normalizeInput || token) && meantDepth < 8) {
    const important = token && /!\s*important/i.test(value)
      ? ' !important is not used: the theme places its own rules.'
      : '';
    const unsafeRepair = token
      ? colorTokenMeantRepair(property, value, tokenTypes, meantDepth)
      : colorPropertyDebrisRepair(property, value, tokenTypes, meantDepth);
    const useUnsafeRepair = unsafeRepair ? ` Use ${JSON.stringify(unsafeRepair)}.` : '';
    return `"${unsafeTyped}" cannot be a CSS value: it has a ; { } < > or a newline, a comment, !important, an unclosed bracket or quote, or an old browser hack (\\9, \\0) at its end.${important}${useUnsafeRepair}`;
  }
  if (token && new RegExp(String.raw`var\(\s*${property.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\s*[,)]`, 'i').test(value)) {
    return `${property} would read itself, so it would have no value at all.`;
  }
  const lone = WHOLE_VAR_FALLBACK.exec(value.trim());
  if (token && !lone && /\bvar\(/i.test(value)) {
    for (const reference of colorVarReferences(value)) {
      const body = reference.text.slice(4, -1);
      let comma = -1;
      let depth = 0;
      for (let index = 0; index < body.length; index++) {
        if (body[index] === '(') depth++;
        else if (body[index] === ')') depth--;
        else if (body[index] === ',' && depth === 0) { comma = index; break; }
      }
      if (comma >= 0) {
        const fallback = body.slice(comma + 1).trim();
        const within = colorEnclosingFunctions(value, reference.at);
        const channel = within.some(fn => /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)$/i.test(fn));
        if (!channel && fallback === '') {
          return `${property} is a color; the var() in "${value}" has an empty fallback, which leaves it with no value when the variable is unset.`;
        }
        if (!channel && fallback && !/\bvar\(/i.test(fallback) && !/^[a-z-]+\(/i.test(fallback) &&
            !isColorValue(fallback) && !/^light-dark\(/i.test(fallback)) {
          return `${property} is a color; "${fallback}" is not one.`;
        }
      }
      const inner = WHOLE_VAR_FALLBACK.exec(reference.text);
      if (!inner) continue;
      const referenced = inner[1];
      const kind = tokenTypes?.[referenced];
      if (!kind || kind === 'other' || kind === 'color') continue;
      const example = colorKindExamples[kind];
      const colorExample = colorKindExamples.color;
      if (!example) continue;
      const actual = value.slice(0, reference.at) + example + value.slice(reference.end);
      const possible = value.slice(0, reference.at) + colorExample + value.slice(reference.end);
      if (directColorProblem(actual, false) && !directColorProblem(possible, false)) {
        return `${property} is a color; in "${value}", ${referenced} sits where a color goes, and ${referenced} is a ${kind}, so the browser would drop the value.`;
      }
    }
  }
  const referencedType = lone && tokenTypes?.[lone[1]];
  // Astryx 0.7.17: a whole var() of another kind is refused even with a
  // valid fallback. On a color token any other kind is named (`is a
  // color`); on a part's color property a token of type 'other' carries
  // no kind verdict and passes, as tokenKindMismatch skips it.
  if (referencedType && referencedType !== 'color' && (token || referencedType !== 'other')) {
    return token
      ? `${property} is a color; ${lone[1]} is a ${referencedType}.`
      : `${property} takes a color; ${lone[1]} is a ${referencedType}, so the browser would drop it.`;
  }
  if (token && lone?.[2] != null) {
    const problem = colorVarFallbackProblem(property, value.trim(), lone[2], tokenTypes);
    if (problem) return problem;
  }
  // The authored-source compile path uses Astryx 0.7.17
  // propertyValueProblem: for a color property it cannot disprove a var()
  // or a color function's inner well-formedness, only whether the outer
  // value is a color at all. The interactive/settings path uses the
  // stricter isFixedColor shape check, plus the inner-fallback check below.
  const compileProperty = !token && normalizeInput === false;
  let problem = compileProperty
    ? (CSS_WIDE.includes(String(value).trim().toLowerCase()) || /\bvar\(/i.test(value) || isColorValue(value)
      ? null
      : 'it is not a CSS color')
    : directColorProblem(value, !token, {deferVarFallbacks: !token});
  // Astryx 0.7.17's color-property verdict is isColorValue itself: a value
  // that is one whole var() with a fallback is a color only when its
  // fallback is one, recursively — the fallback is what shows when the
  // variable is unset. The deferral above holds the var() arm back so this
  // test decides; a var() inside a larger value stays the inner-fallback
  // check's below.
  if (!token && !compileProperty && !problem) {
    const wholeVar = WHOLE_VAR_FALLBACK.exec(String(value).trim());
    if (wholeVar && wholeVar[2] != null && !isColorValue(String(value).trim())) {
      problem = 'it is not a CSS color';
    }
  }
  // Astryx 0.7.17 checkSetting: inside a larger color value, each var()
  // fallback is the color shown when its variable is unset. A whole-value
  // var() is exempt, as are channels of a color function.
  if (!token && !compileProperty && !problem) {
    for (const {fallback, within} of innerColorVarFallbacks(value)) {
      if (
        within.some(fn => /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)$/i.test(fn)) ||
        /\bvar\(/i.test(fallback)
      ) continue;
      if (fallback === '') {
        return `${property} takes a color; the var() in "${String(value).trim()}" has an empty fallback, which leaves it with no color when the variable is unset.`;
      }
      if (!isColorValue(fallback)) {
        return `${property} takes a color; "${fallback}", a var() fallback in "${String(value).trim()}", is not one, so the ${property} is lost when the variable is unset.`;
      }
    }
  }
  // Astryx 0.7.17 keeps the verdict compact: a token is a color and the
  // value is not one, while a part's property takes a color. Its one
  // property-specific explanation is the gradient destination, which its
  // /gradient/ substring test reaches wherever in the value the layer sits
  // — a list of layers, a var() fallback, a color-mix() side.
  const gradientGuidance = !token && problem === 'gradients go in background'
    ? ' Gradients go in background.'
    : '';
  // Astryx 0.7.17 offers the nearest color repair as a do-this-instead
  // command: the modern syntax of a comma color CSS does not take as
  // written (exact token-for-token, so its vetting keeps it), or the color
  // name a mistyped word is nearest. On a token it offers the syntax repair
  // alone — its typed-value corrections never guess a word. The editor
  // helper shows the repair inline, the same shape its property-grammar
  // helpers already use.
  const repair = problem
    ? token
      ? colorTokenMeantRepair(property, value, tokenTypes, meantDepth)
      : nearestColorName(value)
    : null;
  const useRepair = repair ? ` Use ${JSON.stringify(repair)}.` : '';
  return problem
    ? token
      ? `${property} is a color; "${String(value).trim()}" is not one.${useRepair}`
      : `${property} takes a color; "${String(value).trim()}" is not one.${gradientGuidance}${useRepair}`
    : null;
}

/**
 * The reference CLI's do-this-instead command for a refused color value, as
 * Astryx 0.7.17 shapes it (api/theme-edit/_check.mjs checkPropertyRefusal):
 * a value with `gradient` anywhere in it is offered as a background on the
 * same part; any other repairable value is offered as the same property
 * setting, with the scope flags the original command carried. Returns the
 * command text without the editor's command prefix (`syntrofic theme editor`), or
 * null when the value has no repair. The gradient line carries no mode or
 * state flags, as the reference CLI's does not.
 * @param {string} property the part's property the value was typed for
 * @param {string} value the typed value
 * @param {{slug: string, on?: string, when?: string, state?: string, mode?: string}} scope
 * @returns {string | null}
 */
export function editorColorValueRepair(property, value, {slug, on, when, state, mode} = {}) {
  const v = String(value ?? '').trim();
  const quote = argument =>
    /^[A-Za-z0-9@/._-]+$/u.test(argument) ? argument : `'${argument.replace(/'/gu, `'\\''`)}'`;
  const flags = [
    on ? `--on ${quote(on)}` : '',
    when ? `--when ${quote(when)}` : '',
    state ? `--state ${quote(state)}` : '',
    mode ? `--mode ${quote(mode)}` : '',
  ].filter(Boolean);
  if (/gradient/.test(v)) {
    return `set ${quote(slug)} background ${quote(v)}${on ? ` --on ${quote(on)}` : ''}`;
  }
  const repair = nearestColorName(v);
  if (!repair) return null;
  return `set ${quote(slug)} ${quote(property)} ${quote(repair)}${flags.length ? ` ${flags.join(' ')}` : ''}`;
}

