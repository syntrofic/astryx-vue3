// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/theme/Theme.tsx（props 面）

import type {DefinedTheme} from './defineTheme';
import type {ThemeMode} from './types';

/**
 * An already-built theme object: the output of `astryx theme build`, a
 * `@syntrofic/theme-<name>/built` module, or the same data loaded as JSON or
 * an `as const` literal. Such values carry `__built` as a plain boolean and
 * readonly arrays, so they are typed structurally rather than as DefinedTheme;
 * at runtime <Theme> treats them exactly like a defined theme.
 */
export type BuiltTheme = {
  readonly name: string;
  readonly __built: boolean;
  readonly tokens: Readonly<Record<string, string>>;
  readonly [key: string]: unknown;
};

/** Anything <Theme> accepts as its `theme`. */
export type ThemeInput = DefinedTheme | BuiltTheme;

/**
 * Theme provider props
 */
export interface ThemeProps {
  /** Theme from defineTheme() or a generated /built theme entry */
  theme: DefinedTheme;
  /**
   * Color mode. `system` takes the page's light or dark scheme: the reader's
   * preference, unless the page or its host sets the root's scheme.
   */
  mode?: ThemeMode;
}

/**
 * A value that is not a theme applies no theme of its own: the subtree keeps
 * the theme around it, or the default tokens at the root. Runtime values can
 * still hold a non-theme (e.g. `theme="dark"` by mistake); Theme.vue guards
 * with `isDefinedTheme` the way the official component does.
 */
export type ThemePropValue = ThemeInput | string | null | undefined;
