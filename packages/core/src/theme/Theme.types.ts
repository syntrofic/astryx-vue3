// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/theme/Theme.tsx（props 面）

import type {DefinedTheme} from './defineTheme';
import type {ThemeMode} from './types';

/**
 * Theme provider props
 */
export interface ThemeProps {
  /** Theme from defineTheme() */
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
export type ThemePropValue = DefinedTheme | string | null | undefined;
