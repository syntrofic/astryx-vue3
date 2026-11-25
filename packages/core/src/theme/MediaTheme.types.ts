// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/theme/MediaTheme.tsx（props 面）

/** Surface luminance context, or `"off"` for no media context at all. */
export type MediaThemeMode = 'dark' | 'light' | 'auto' | 'off';

export interface MediaThemeProps {
  /**
   * The surface luminance context for children.
   * - `"dark"` — children are on a dark background (get light text/icons)
   * - `"light"` — children are on a light background (get dark text/icons)
   * - `"auto"` — measure the painted surface and use whichever side reads
   *   better on it
   * - `"off"` — children keep the ambient theme
   */
  mode: MediaThemeMode;
  /**
   * Which side `mode="auto"` uses when the surface cannot be measured.
   * @default "dark"
   */
  fallback?: 'dark' | 'light';
}
