// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file colors.stylex.ts
 * @input The theme's icon colour roles
 * @output iconColorStyles, one colour style per SVGIconColor
 * @position Shared by SVGIcon and WeightedSVGIcon, so both paint the same
 *   roles for the same `color`
 */

import type {CSSProperties} from 'vue';

export const iconColorStyles = {
  primary: {color: 'var(--color-icon-primary)'},
  secondary: {color: 'var(--color-icon-secondary)'},
  disabled: {color: 'var(--color-icon-disabled)'},
  accent: {color: 'var(--color-accent)'},
  positive: {color: 'var(--color-icon-success)'},
  negative: {color: 'var(--color-icon-error)'},
  warning: {color: 'var(--color-icon-warning)'},
  inherit: {color: 'inherit'},
} satisfies Record<string, CSSProperties>;
