// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/theme/types.ts（主题相关子集）

/** Shared text types retain their declarations and augmentation points in Text. */
export type {
  BuiltinTextColor,
  BuiltinTextType,
  CustomTextTypes,
  TextColor,
  TextSize,
  TextType,
  TextWeight,
} from '../components/Text/Text.types';

/**
 * Named font weight — maps to var(--font-weight-*) at the token layer.
 * Raw CSS values (e.g. '800') are accepted as an escape hatch.
 */
export type FontWeight =
  | 'normal'
  | 'medium'
  | 'semibold'
  | 'bold'
  | (string & {});

/**
 * A typography role declaration (body, heading, or code).
 *
 * Fonts must be loaded by the consumer (e.g. via a <link> tag in <head>
 * or an @import in CSS). Astryx does not handle font loading — it only
 * sets the font-family token so the font is used once available.
 */
export interface TypographyRole {
  /** Primary font name — must be loaded by the consumer */
  family?: string;
  /** CSS fallback font stack (appended after family in the computed --font-* token) */
  fallbacks?: string;
  /** Default font weight for this role */
  weight?: FontWeight;
  /** Per-level weight overrides (heading only: keys are heading levels 1–6) */
  weights?: Partial<Record<1 | 2 | 3 | 4 | 5 | 6, FontWeight>>;
}

/**
 * Unified typography configuration.
 *
 * - `scale` controls the geometric type scale (base size + ratio)
 * - `body`, `heading`, `code` declare fonts, fallbacks, weights per role
 */
export interface TypographyConfig {
  /** Type scale: generates text size tokens from base + ratio */
  scale?: {base: number; ratio: number};
  /** Body text font configuration */
  body?: TypographyRole;
  /** Heading font configuration. */
  heading?: TypographyRole;
  /** Code/monospace font configuration. */
  code?: TypographyRole;
}

/**
 * Theme mode. `system` takes the page's light or dark scheme: the reader's
 * preference, unless the page or its host sets the root's scheme.
 */
export type ThemeMode = 'system' | 'light' | 'dark';

/**
 * Heading element tags (h1–h6), used by prose theming.
 */
export type HeadingTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
