// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/previewThemes.ts.

/**
 * @file previewThemes.ts
 * @input the vendored theme packages' built theme objects
 * @output Selectable theme options + value→theme lookup for the playground
 * @position Playground — single source of truth for selectable themes,
 *   shared by the shell (Themes menu, theme editor seeding) and the preview
 *   iframe (preview-theme resolution).
 *
 * Upstream derives this list from the generated registries of installed
 * `@astryxdesign/theme-*` packages — exactly six released themes. This repo
 * additionally vendors `chocolate`, which upstream never published, so it is
 * deliberately excluded here (gap-analysis A.6).
 *
 * Shape note: the vendored `built.js` objects carry the theme's flattened
 * token map + component overrides. The preview re-runs `defineTheme` over
 * those maps and lets runtime injection paint them, so no theme CSS file has
 * to load inside the sandboxed document.
 */

import type {DefinedTheme} from '@syntrofic/core/theme';

import {neutralTheme} from '../../../../../packages/theme-neutral/src/built.js';
import {butterTheme} from '../../../../../packages/theme-butter/src/built.js';
import {stoneTheme} from '../../../../../packages/theme-stone/src/built.js';
import {matchaTheme} from '../../../../../packages/theme-matcha/src/built.js';
import {gothicTheme} from '../../../../../packages/theme-gothic/src/built.js';
import {y2kTheme} from '../../../../../packages/theme-y2k/src/built.js';

export interface PlaygroundThemeSeed {
  /** Short, stable key used as the selector value + postMessage payload. */
  value: string;
  /** Human-readable label shown in the selector. */
  label: string;
  /** Flattened token map of the theme, as vendored. */
  tokens: Record<string, string>;
  /** Component overrides of the theme, as vendored. */
  components: unknown;
}

interface BuiltThemeModule {
  name: string;
  __built: true;
  tokens: Record<string, string>;
  components?: unknown;
}

function toSeed(theme: BuiltThemeModule, label: string): PlaygroundThemeSeed {
  return {
    value: theme.name,
    label,
    tokens: theme.tokens,
    components: theme.components ?? {},
  };
}

// Labels mirror the upstream playground menu (displayName with the "theme"
// noise stripped, title-cased) — upstream order is alphabetical by label.
const SEEDS: PlaygroundThemeSeed[] = [
  toSeed(butterTheme as BuiltThemeModule, 'Butter'),
  toSeed(gothicTheme as BuiltThemeModule, 'Gothic'),
  toSeed(matchaTheme as BuiltThemeModule, 'Matcha'),
  toSeed(neutralTheme as BuiltThemeModule, 'Neutral'),
  toSeed(stoneTheme as BuiltThemeModule, 'Stone'),
  toSeed(y2kTheme as BuiltThemeModule, 'Y2K'),
].sort((a, b) => a.label.localeCompare(b.label));

export const PLAYGROUND_THEME_OPTIONS = SEEDS.map(({value, label}) => ({
  value,
  label,
}));

export const themeSeedByValue: Record<string, PlaygroundThemeSeed> =
  Object.fromEntries(SEEDS.map(seed => [seed.value, seed]));

/** Preferred initial theme — neutral if present, else the first available. */
export const DEFAULT_PLAYGROUND_THEME =
  SEEDS.find(seed => seed.value === 'neutral')?.value ??
  SEEDS[0]?.value ??
  'neutral';

/** The themes' display metadata for the preview, keyed by value. */
export type {DefinedTheme};
