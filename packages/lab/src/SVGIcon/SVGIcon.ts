// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {SVGAttributes} from 'vue';

export type SVGIconVariation =
  'linear' | 'bold' | 'twotone' | 'bulk' | 'broken';
export type SVGIconSize = 'xsm' | 'sm' | 'md' | 'lg';
export type SVGIconColor =
  | 'primary'
  | 'secondary'
  | 'disabled'
  | 'accent'
  | 'positive'
  | 'negative'
  | 'warning'
  | 'inherit';

/**
 * Role determines how an element behaves across variations.
 * - "fill": closed shapes — stroked in linear, filled in bold
 * - "stroke": lines/detail strokes — always rendered as strokes
 */
export type IconShapeRole = 'fill' | 'stroke';

/** Shape element within an icon layer */
export interface IconShape {
  /** SVG element type */
  type: 'path' | 'circle' | 'rect' | 'line' | 'polyline' | 'polygon';
  /** SVG attributes for this shape (d, cx, cy, r, points, x1, y1, etc.) */
  attrs: Record<string, string>;
  /**
   * How this element behaves across variations.
   * @default 'fill'
   */
  role?: IconShapeRole;
}

/** Definition of an SVG icon's geometry */
export interface SVGIconDef {
  /** Display name */
  name: string;
  /** ViewBox dimensions (default: "0 0 24 24") */
  viewBox?: string;
  /** Primary layer shapes (main outlines) */
  primary: IconShape[];
  /** Secondary layer shapes (detail elements) */
  secondary?: IconShape[];
}

export interface SVGIconProps extends /* @vue-ignore */ Omit<SVGAttributes, 'color' | 'stroke-width'> {
  className?: string;

  /** The icon definition containing path data */
  icon: SVGIconDef;
  /**
   * Visual variation preset.
   * @default 'linear'
   */
  variation?: SVGIconVariation;
  /**
   * Icon size with optical stroke compensation.
   * @default 'md'
   */
  size?: SVGIconSize;
  /**
   * Semantic color.
   * @default 'primary'
   */
  color?: SVGIconColor;
  /** Override stroke width (bypasses optical compensation). */
  strokeWidth?: number;
}

