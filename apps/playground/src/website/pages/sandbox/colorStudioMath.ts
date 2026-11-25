// Copyright (c) Meta Platforms, Inc. and affiliates.
// Color Studio math from Astryx Sandbox 0.7.17 (MIT).

// === sRGB ↔ Linear ===
function srgbToLinear(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  const s = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return Math.round(Math.min(255, Math.max(0, s * 255)));
}

// === Linear RGB ↔ XYZ (D65) ===

function linearRgbToXyz(r: number, g: number, b: number): [number, number, number] {
  return [
    0.4124564 * r + 0.3575761 * g + 0.1804375 * b,
    0.2126729 * r + 0.7151522 * g + 0.072175 * b,
    0.0193339 * r + 0.119192 * g + 0.9503041 * b,
  ];
}

function xyzToLinearRgb(
  x: number,
  y: number,
  z: number,
): [number, number, number] {
  return [
    3.2404542 * x - 1.5371385 * y - 0.4985314 * z,
    -0.969266 * x + 1.8760108 * y + 0.041556 * z,
    0.0556434 * x - 0.2040259 * y + 1.0572252 * z,
  ];
}

// === XYZ ↔ CIELab ===
const D65: [number, number, number] = [0.95047, 1.0, 1.08883];

function labF(t: number): number {
  const d = 6 / 29;
  return t > d * d * d ? Math.cbrt(t) : t / (3 * d * d) + 4 / 29;
}

function labFInv(t: number): number {
  const d = 6 / 29;
  return t > d ? t * t * t : 3 * d * d * (t - 4 / 29);
}

function xyzToLab(x: number, y: number, z: number): [number, number, number] {
  const fx = labF(x / D65[0]), fy = labF(y / D65[1]), fz = labF(z / D65[2]);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function labToXyz(L: number, a: number, b: number): [number, number, number] {
  const fy = (L + 16) / 116,
    fx = a / 500 + fy,
    fz = fy - b / 200;
  return [labFInv(fx) * D65[0], labFInv(fy) * D65[1], labFInv(fz) * D65[2]];
}

// === HCT Types ===
interface HCT {
  hue: number;
  chroma: number;
  tone: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full =
    h.length === 3 ? h.split('').map(digit => digit + digit).join('') : h.slice(0, 6);
  const n = parseInt(full, 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map(c =>
        Math.round(Math.max(0, Math.min(255, c)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

export function hexToHct(hex: string): HCT {
  const [r, g, b] = hexToRgb(hex);
  const [x, y, z] = linearRgbToXyz(srgbToLinear(r), srgbToLinear(g), srgbToLinear(b));
  const [L, a, bLab] = xyzToLab(x, y, z);
  let hue = Math.atan2(bLab, a) * 180 / Math.PI;
  if (hue < 0) hue += 360;
  return {hue, chroma: Math.sqrt(a * a + bLab * bLab), tone: Math.max(0, Math.min(100, L))};
}

export function hctToHex(hct: HCT): string {
  const {hue, chroma, tone} = hct;
  if (tone <= 0) {
    return '#000000';
  }
  if (tone >= 100) {
    return '#ffffff';
  }
  if (chroma < 0.5) {
    const y = labFInv((tone + 16) / 116);
    const g = linearToSrgb(y);
    return rgbToHex(g, g, g);
  }
  let lo = 0,
    hi = chroma,
    best = '#000000';
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    const hRad = (hue * Math.PI) / 180;
    const a = Math.cos(hRad) * mid,
      b = Math.sin(hRad) * mid;
    const [x, y, z] = labToXyz(tone, a, b);
    const [lr, lg, lb] = xyzToLinearRgb(x, y, z);
    const r = linearToSrgb(lr),
      g = linearToSrgb(lg),
      bv = linearToSrgb(lb);
    const ok =
      Math.abs(srgbToLinear(r) - lr) < 0.02 &&
      Math.abs(srgbToLinear(g) - lg) < 0.02 &&
      Math.abs(srgbToLinear(bv) - lb) < 0.02 &&
      r >= 0 &&
      r <= 255 &&
      g >= 0 &&
      g <= 255 &&
      bv >= 0 &&
      bv <= 255;
    if (ok) {
      best = rgbToHex(r, g, bv);
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return best;
}

// === OKLCH ===
// Perceptually uniform color space where equal chroma looks equally
// saturated across all hues at the same lightness.

function linearRgbToOklab(
  r: number,
  g: number,
  b: number,
): [number, number, number] {
  const l_ = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m_ = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s_ = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;
  const l = Math.cbrt(l_);
  const m = Math.cbrt(m_);
  const s = Math.cbrt(s_);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function oklabToLinearRgb(
  L: number,
  a: number,
  b: number,
): [number, number, number] {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

interface OKLCH {
  L: number; // 0–1
  C: number; // 0–~0.4
  H: number; // 0–360 degrees
}

export function hexToOklch(hex: string): OKLCH {
  const [r, g, b] = hexToRgb(hex);
  const [labL, labA, labB] = linearRgbToOklab(
    srgbToLinear(r),
    srgbToLinear(g),
    srgbToLinear(b),
  );
  let H = (Math.atan2(labB, labA) * 180) / Math.PI;
  if (H < 0) {
    H += 360;
  }
  return {
    L: labL,
    C: Math.sqrt(labA * labA + labB * labB),
    H,
  };
}

function oklchToHex(oklch: OKLCH): string {
  const {L, C, H} = oklch;
  if (L <= 0) {
    return '#000000';
  }
  if (L >= 1) {
    return '#ffffff';
  }
  const hRad = (H * Math.PI) / 180;
  const a = C * Math.cos(hRad);
  const b = C * Math.sin(hRad);
  const [lr, lg, lb] = oklabToLinearRgb(L, a, b);
  const r = linearToSrgb(Math.max(0, lr));
  const g = linearToSrgb(Math.max(0, lg));
  const bv = linearToSrgb(Math.max(0, lb));
  return rgbToHex(r, g, bv);
}

function oklchInGamut(L: number, C: number, H: number): boolean {
  const hRad = (H * Math.PI) / 180;
  const a = C * Math.cos(hRad);
  const b = C * Math.sin(hRad);
  const [lr, lg, lb] = oklabToLinearRgb(L, a, b);
  return (
    lr >= -0.001 &&
    lr <= 1.001 &&
    lg >= -0.001 &&
    lg <= 1.001 &&
    lb >= -0.001 &&
    lb <= 1.001
  );
}

export function oklchClampedHex(L: number, C: number, H: number): string {
  if (oklchInGamut(L, C, H)) {
    return oklchToHex({L, C, H});
  }
  let lo = 0,
    hi = C;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    if (oklchInGamut(L, mid, H)) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return oklchToHex({L, C: lo, H});
}

export function maxOklchChroma(hue: number, L: number): number {
  let lo = 0;
  let hi = 0.4;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (oklchInGamut(L, mid, hue)) lo = mid;
    else hi = mid;
  }
  return lo;
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex.slice(0, 7));
  const linearize = (channel: number) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

// === Tonal Palette ===
const TONE_STEPS = [
  0, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 99, 100,
] as const;

// CIELab L* (0–100) to OKLAB L (0–1).
// L* → relative luminance Y, then OKLAB L ≈ Y^(1/3).
export function toneToOklabL(tone: number): number {
  if (tone <= 0) {
    return 0;
  }
  if (tone >= 100) {
    return 1;
  }
  const Y = tone > 8 ? Math.pow((tone + 16) / 116, 3) : tone / 903.3;
  return Math.cbrt(Y);
}

function oklchTonalPalette(
  hue: number,
  chroma: number,
  vibrancy: number = 1.0,
): Record<(typeof TONE_STEPS)[number], string> {
  const result = {} as Record<(typeof TONE_STEPS)[number], string>;
  const c = chroma * vibrancy;
  for (const t of TONE_STEPS) {
    const L = toneToOklabL(t);
    result[t] = oklchClampedHex(L, c, hue);
  }
  return result;
}

// === Palette Types ===

export type ThemeRole =
  | 'accent'
  | 'success'
  | 'error'
  | 'warning'
  | 'blue'
  | 'cyan'
  | 'gray'
  | 'green'
  | 'orange'
  | 'pink'
  | 'purple'
  | 'red'
  | 'teal'
  | 'yellow';

export interface PaletteColor {
  id: string;
  name: string;
  hex: string;
  role?: ThemeRole;
  chroma?: number;
}

export const THEME_ROLES: {value: ThemeRole; label: string; group: string}[] = [
  // Core
  {value: 'accent', label: 'Accent', group: 'Core'},
  {value: 'gray', label: 'Gray', group: 'Core'},
  // Status / Semantic
  {value: 'success', label: 'Success', group: 'Status'},
  {value: 'warning', label: 'Warning', group: 'Status'},
  {value: 'error', label: 'Error', group: 'Status'},
  // Categorical — ordered by hue wheel
  {value: 'red', label: 'Red', group: 'Categorical'},
  {value: 'orange', label: 'Orange', group: 'Categorical'},
  {value: 'yellow', label: 'Yellow', group: 'Categorical'},
  {value: 'green', label: 'Green', group: 'Categorical'},
  {value: 'teal', label: 'Teal', group: 'Categorical'},
  {value: 'cyan', label: 'Cyan', group: 'Categorical'},
  {value: 'blue', label: 'Blue', group: 'Categorical'},
  {value: 'purple', label: 'Purple', group: 'Categorical'},
  {value: 'pink', label: 'Pink', group: 'Categorical'},
];

const CATEGORICAL_ROLES: ThemeRole[] = [
  'blue',
  'cyan',
  'gray',
  'green',
  'orange',
  'pink',
  'purple',
  'red',
  'teal',
  'yellow',
];
const STATUS_ROLES: ThemeRole[] = ['success', 'error', 'warning'];

// Per-hue OKLCH chroma defaults. Green/teal/cyan are pulled back since
// they appear hotter at light tones in sRGB.
const BASE = 0.13;
export const DEFAULT_OKLCH_CHROMA: Record<string, number> = {
  red: BASE,
  orange: BASE,
  yellow: BASE * 0.95,
  green: BASE * 0.7,
  teal: BASE * 0.65,
  cyan: BASE * 0.7,
  blue: BASE,
  purple: BASE,
  pink: BASE,
  gray: 0.01,
  success: BASE * 0.7,
  warning: BASE * 0.95,
  error: BASE,
  accent: 0.15,
};

// OKLCH hue defaults for each role
export const DEFAULT_OKLCH_HUE: Record<string, number> = {
  red: 25,
  orange: 55,
  yellow: 90,
  green: 145,
  teal: 175,
  cyan: 200,
  blue: 260,
  purple: 300,
  pink: 350,
  gray: 264,
  success: 145,
  warning: 85,
  error: 25,
  accent: 264,
};

export interface ThemeOptions {
  warmth: 'warm' | 'cool' | 'neutral';
  surfaceStyle: 'tinted' | 'neutral';
  exactAccent: boolean;
  vibrancy: number;
  radiusMultiplier: number;
}

function hexWithAlpha(hex: string, a: number): string {
  return (
    hex.substring(0, 7) +
    Math.round(a * 255)
      .toString(16)
      .padStart(2, '0')
  );
}

function buildThemeTokens(
  palette: PaletteColor[],
  options: ThemeOptions,
): {accentHex: string; tokens: Record<string, string | [string, string]>} {
  const accentColor = palette.find(c => c.role === 'accent') ?? palette[0];
  const accentHex = accentColor?.hex ?? '#0064E0';
  const tokens: Record<string, string | [string, string]> = {};

  if (options.surfaceStyle === 'neutral') {
    tokens['--color-background-surface'] = '#FFFFFF';
    tokens['--color-background-card'] = '#FFFFFF';
  }

  if (options.exactAccent) {
    const aOklch = hexToOklch(accentHex);
    const accentDark = oklchClampedHex(
      Math.min(aOklch.L + 0.2, 0.82),
      aOklch.C * 0.9,
      aOklch.H,
    );
    tokens['--color-accent'] = [accentHex, accentDark];
    tokens['--color-accent-muted'] = [
      hexWithAlpha(accentHex, 0.2),
      hexWithAlpha(accentDark, 0.25),
    ];
  }

  const v = options.vibrancy;

  for (const pc of palette) {
    if (!pc.role || pc.role === 'accent') {
      continue;
    }
    const oklch = hexToOklch(pc.hex);
    const defaultC = DEFAULT_OKLCH_CHROMA[pc.role] ?? 0.13;
    const chrm =
      pc.role === 'gray'
        ? Math.min(oklch.C, 0.02) * v
        : Math.max(oklch.C, defaultC) * v;

    // Generate the OKLCH tonal palette — same function the ramps use.
    // Token values are pulled from specific tone stops so components
    // render the exact colors shown in the ramp.
    const pal = oklchTonalPalette(oklch.H, chrm);

    if (CATEGORICAL_ROLES.includes(pc.role)) {
      const name = pc.role;
      // bg: T90 light / T30 dark, border: T80/T40, icon+text: T30/T80
      tokens[`--color-background-${name}`] = [pal[90], pal[30]];
      tokens[`--color-border-${name}`] = [pal[80], pal[40]];
      tokens[`--color-icon-${name}`] = [pal[30], pal[80]];
      tokens[`--color-text-${name}`] = [pal[30], pal[80]];
    }

    if (STATUS_ROLES.includes(pc.role)) {
      const name = pc.role;
      tokens[`--color-${name}`] = [pal[40], pal[60]];
      tokens[`--color-${name}-muted`] = [
        hexWithAlpha(pal[40], 0.2),
        hexWithAlpha(pal[60], 0.25),
      ];
      tokens[`--color-on-${name}`] = [pal[99], pal[10]];
    }
  }

  return {accentHex, tokens};
}

export function generateExportCode(
  palette: PaletteColor[],
  options: ThemeOptions,
): string {
  const {accentHex, tokens} = buildThemeTokens(palette, options);
  const lines: string[] = [];
  lines.push(`defineTheme({`);
  lines.push(`  name: 'my-theme',`);
  lines.push(`  color: {`);
  lines.push(`    accent: '${accentHex}',`);
  lines.push(`    neutralStyle: '${options.warmth}',`);
  lines.push(`  },`);
  lines.push(`  radius: { base: 4, multiplier: ${options.radiusMultiplier} },`);

  const tokenKeys = Object.keys(tokens);
  if (tokenKeys.length > 0) {
    lines.push(`  tokens: {`);
    for (const key of tokenKeys) {
      const val = tokens[key];
      if (Array.isArray(val)) {
        lines.push(`    '${key}': ['${val[0]}', '${val[1]}'],`);
      } else {
        lines.push(`    '${key}': '${val}',`);
      }
    }
    lines.push(`  },`);
  }
  lines.push(`})`);
  return lines.join('\n');
}

// === Parse color string ===
export function parseColorInput(input: string): string | null {
  const s = input.trim();
  if (/^#?[0-9a-f]{3}$/i.test(s)) {
    const h = s.replace('#', '');
    return '#' + h.split('').map(digit => digit + digit).join('');
  }
  if (/^#?[0-9a-f]{6}$/i.test(s)) {
    return '#' + s.replace('#', '');
  }
  const rgbM = s.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (rgbM) {
    return rgbToHex(Number(rgbM[1]), Number(rgbM[2]), Number(rgbM[3]));
  }
  const hslM = s.match(/^hsla?\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%/);
  if (hslM) {
    const hh = Number(hslM[1]) / 360,
      ss = Number(hslM[2]) / 100,
      ll = Number(hslM[3]) / 100;
    const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss,
      p = 2 * ll - q;
    const h2r = (pp: number, qq: number, t: number) => {
      if (t < 0) {
        t += 1;
      }
      if (t > 1) {
        t -= 1;
      }
      if (t < 1 / 6) {
        return pp + (qq - pp) * 6 * t;
      }
      if (t < 1 / 2) {
        return qq;
      }
      if (t < 2 / 3) {
        return pp + (qq - pp) * (2 / 3 - t) * 6;
      }
      return pp;
    };
    return rgbToHex(
      Math.round(h2r(p, q, hh + 1 / 3) * 255),
      Math.round(h2r(p, q, hh) * 255),
      Math.round(h2r(p, q, hh - 1 / 3) * 255),
    );
  }
  return null;
}
