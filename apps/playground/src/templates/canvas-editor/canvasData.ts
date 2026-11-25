// Copyright (c) Meta Platforms, Inc. and affiliates.

export const FRAME = {width: 1080, height: 1920};

export const PHOTO_LAYER_SRC = '/template-assets/moody-scene-vertical-1.png';

export type LayerKind = 'text' | 'image';

/** What the Appearance submenu sets on the editor chrome. */

/** The menubar's menus, left to right. */
/** Horizontal and vertical placement of a text layer inside its box. */
export type AlignX = 'start' | 'center' | 'end' | 'justify';
export type AlignY = 'start' | 'center' | 'end';
export type Decoration = 'none' | 'underline' | 'line-through';
export type Transform = 'none' | 'capitalize' | 'uppercase' | 'lowercase';

/**
 * The nine CSS filters the image inspector exposes, in the order they are
 * listed there. Kept as one record so a layer carries a single `filters`
 * object and the artboard can build a `filter` string by walking it, rather
 * than nine optional fields that every read has to spell out.
 */
export interface Filters {
  blur: number;
  brightness: number;
  contrast: number;
  grayscale: number;
  hue: number;
  invert: number;
  opacity: number;
  saturate: number;
  sepia: number;
}

/** A drop shadow, in the four numbers the shadow popover edits. */
export interface Shadow {
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string;
}

export interface Layer {
  id: string;
  name: string;
  kind: LayerKind;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  /**
   * Padding is two numbers, not one: a poster's inset is almost never square,
   * and a single field makes the common case — wide margins, tight leading
   * above and below — impossible to express without opening a per-side
   * editor. Inline is the left/right pair, block the top/bottom, matching the
   * axis names CSS uses for the same thing.
   */
  paddingInline: number;
  paddingBlock: number;
  radius: number;
  isLocked: boolean;
  /** Copy for a text layer; the alt text for an image layer. */
  content: string;
  /** Undefined means the slot is empty and the field shows its placeholder. */
  border?: string;
  fill?: string;
  /** The shadow cast by the layer's box. */
  shadow?: Shadow;
  /** Type settings. Only text layers carry them, and only they show them. */
  family?: string;
  weight?: string;
  color?: string;
  size?: number;
  line?: number;
  tracking?: number;
  alignX?: AlignX;
  alignY?: AlignY;
  isItalic?: boolean;
  decoration?: Decoration;
  transform?: Transform;
  /**
   * The shadow cast by the glyphs, which is a different property from the
   * one in Styles: that one is the box's, this one is the type's, and a
   * layer can carry both.
   */
  textShadow?: Shadow;
  stroke?: number;
  /** Image settings. Only image layers carry them. */
  fit?: string;
  filters?: Filters;
}

export const NO_SHADOW: Shadow = {x: 0, y: 0, blur: 0, spread: 0, color: '#000000'};

export const NO_FILTERS: Filters = {
  blur: 0,
  brightness: 100,
  contrast: 100,
  grayscale: 0,
  hue: 0,
  invert: 0,
  opacity: 100,
  saturate: 100,
  sepia: 0,
};

/** An open document in the strip above the menubar. */
export interface DocumentTabData {
  id: string;
  name: string;
}

// Every tab carries the same mark: varying it per document would imply a
// distinction the editor does not make, and a strip of mixed glyphs is harder
// to scan than a strip of one. A tab stands for an open file, so the file mark
// is the literal one; the frame mark belongs to the layer groups, where it
// names an actual container.
export const INITIAL_TABS: DocumentTabData[] = [
  {id: 'poster', name: 'Salzburg poster'},
  {id: 'brand', name: 'Brand sheet'},
  {id: 'draft', name: 'Untitled draft'},
];

export const INITIAL_LAYERS: Layer[] = [
  {
    id: 'headline',
    name: 'Headline',
    kind: 'text',
    x: 56,
    y: 136,
    width: 968,
    height: 300,
    rotation: 0,
    paddingInline: 0,
    paddingBlock: 0,
    radius: 0,
    isLocked: false,
    content: 'A weekend in Salzburg',
    fill: '#111111',
    family: 'Anton',
    weight: 'Regular',
    color: '#111111',
    size: 112,
    line: 100,
    tracking: -2,
    alignX: 'start',
    alignY: 'start',
    isItalic: false,
    decoration: 'none',
    transform: 'uppercase',
    stroke: 0,
  },
  {
    id: 'dateline',
    name: 'Dateline',
    kind: 'text',
    x: 56,
    y: 56,
    width: 968,
    height: 56,
    rotation: 0,
    paddingInline: 0,
    paddingBlock: 0,
    radius: 0,
    isLocked: false,
    content: 'March 14–16 · Austria',
    family: 'Inter Tight',
    weight: 'Medium',
    color: '#111111',
    size: 26,
    line: 120,
    tracking: 32,
    alignX: 'center',
    alignY: 'start',
    isItalic: false,
    decoration: 'none',
    transform: 'uppercase',
    stroke: 0,
  },
  {
    id: 'photo',
    name: 'Photo',
    kind: 'image',
    x: 0,
    y: 0,
    width: 1080,
    height: 1920,
    rotation: 0,
    paddingInline: 0,
    paddingBlock: 0,
    radius: 0,
    isLocked: true,
    content: 'The Salzach river and old town rooftops at dusk',
    fit: 'Cover',
    filters: NO_FILTERS,
  },
];

export const FILTERS: {
  key: keyof Filters;
  label: string;
  max: number;
  unit: string;
}[] = [
  {key: 'blur', label: 'Blur', max: 20, unit: 'px'},
  {key: 'brightness', label: 'Brightness', max: 200, unit: '%'},
  {key: 'contrast', label: 'Contrast', max: 200, unit: '%'},
  {key: 'grayscale', label: 'Grayscale', max: 100, unit: '%'},
  {key: 'hue', label: 'Hue', max: 360, unit: 'deg'},
  {key: 'invert', label: 'Invert', max: 100, unit: '%'},
  {key: 'opacity', label: 'Opacity', max: 100, unit: '%'},
  {key: 'saturate', label: 'Saturate', max: 200, unit: '%'},
  {key: 'sepia', label: 'Sepia', max: 100, unit: '%'},
];

export const ZOOM_OPTIONS = [
  {value: '0.25', label: '25%'},
  {value: '0.4', label: '40%'},
  {value: '0.6', label: '60%'},
  {value: '1', label: '100%'},
];

export const FONT_OPTIONS = ['Anton', 'Archivo Black', 'Bebas Neue', 'Inter Tight'];
export const WEIGHT_OPTIONS = ['Regular', 'Medium', 'Semibold', 'Bold'];


/** Written once: the Export button and the File menu offer the same three. */
export const EXPORT_FORMATS = [
  'PNG · 1080 × 1920',
  'JPG · 1080 × 1920',
  'PDF · print ready',
];

export interface Hsv {
  h: number;
  s: number;
  v: number;
}

/**
 * The picker thinks in HSV because that is the shape of its two controls — a
 * hue rail and a saturation/value plane — while every value it reads and
 * writes is a hex string. These convert between the two.
 */
export function hsvToHex({h, s, v}: Hsv): string {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6;
    const value =
      (v / 100) * (1 - (s / 100) * Math.max(0, Math.min(k, 4 - k, 1)));
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(5)}${channel(3)}${channel(1)}`;
}

export function hexToHsv(hex: string): Hsv {
  const parsed = /^#?([\da-f]{6})$/i.exec(hex.trim());
  if (!parsed) {
    return {h: 0, s: 0, v: 0};
  }
  const int = parseInt(parsed[1], 16);
  const r = ((int >> 16) & 255) / 255;
  const g = ((int >> 8) & 255) / 255;
  const b = (int & 255) / 255;
  const max = Math.max(r, g, b);
  const span = max - Math.min(r, g, b);
  let h = 0;
  if (span !== 0) {
    if (max === r) {
      h = ((g - b) / span) % 6;
    } else if (max === g) {
      h = (b - r) / span + 2;
    } else {
      h = (r - g) / span + 4;
    }
  }
  return {
    h: (Math.round(h * 60) + 360) % 360,
    s: max === 0 ? 0 : Math.round((span / max) * 100),
    v: Math.round(max * 100),
  };
}

export function filterCss(filters: Filters): string {
  const parts = [
    ['blur', filters.blur, 0, 'px'],
    ['brightness', filters.brightness, 100, '%'],
    ['contrast', filters.contrast, 100, '%'],
    ['grayscale', filters.grayscale, 0, '%'],
    ['hue-rotate', filters.hue, 0, 'deg'],
    ['invert', filters.invert, 0, '%'],
    ['opacity', filters.opacity, 100, '%'],
    ['saturate', filters.saturate, 100, '%'],
    ['sepia', filters.sepia, 0, '%'],
  ] as const;
  const active = parts
    .filter(([, value, neutral]) => value !== neutral)
    .map(([name, value, , unit]) => `${name}(${value}${unit})`);
  return active.length > 0 ? active.join(' ') : 'none';
}

/** `text-shadow` takes no spread, so a text layer's shadow drops it. */
export function shadowCss(shadow: Shadow | undefined): string {
  return shadow
    ? `${shadow.x}px ${shadow.y}px ${shadow.blur}px ${shadow.color}`
    : 'none';
}

