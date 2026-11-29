// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of the docsite's generated playground-scope
// (apps/docsite/scripts/generate-scope.mjs output), constructed statically
// rather than generated — the module surface here is stable.

/**
 * @file previewScope.ts
 * @input static imports of every module user code may import
 * @output `scope`: import specifier → module namespace object
 * @position Playground preview iframe — the runtime require shim's module map.
 *
 * User code compiled by vueRunner runs against a CommonJS `require` shim that
 * resolves through this map (case-insensitively, like upstream). Bare
 * specifiers only — relative specifiers resolve against the virtual file
 * system instead (see vueRunner.ts).
 *
 * Coverage:
 * - `vue` itself (the SAME module instance the preview app runs on, so
 *   compiled render functions share the runtime).
 * - `@syntrofic/core` + every component subpath + theme/utils/composables/
 *   i18n/motion/hooks.
 * - The other published packages: lab / charts / richtext / vega.
 * - The theme packages (metadata + theme objects), so user code can wrap
 *   content in any released theme.
 */

import * as vueModule from 'vue';
import * as coreBarrel from '@syntrofic/core';
import * as coreTheme from '@syntrofic/core/theme';
import * as coreUtils from '@syntrofic/core/utils';
import * as coreComposables from '@syntrofic/core/composables';
import * as coreI18n from '@syntrofic/core/i18n';
import * as coreMotion from '@syntrofic/core/motion';
import * as labBarrel from '@syntrofic/lab';
import * as chartsBarrel from '@syntrofic/charts';
import * as richtextBarrel from '@syntrofic/richtext';
import * as vegaBarrel from '@syntrofic/vega';
import * as themeNeutral from '@syntrofic/theme-neutral';

// The remaining theme packages are not package.json dependencies of this app,
// so — exactly like website/data/themes.ts — they are imported by repo-relative
// path instead of by package name.
import * as themeButter from '../../../../../packages/theme-butter/src/index.ts';
import * as themeStone from '../../../../../packages/theme-stone/src/index.ts';
import * as themeMatcha from '../../../../../packages/theme-matcha/src/index.ts';
import * as themeGothic from '../../../../../packages/theme-gothic/src/index.ts';
import * as themeY2k from '../../../../../packages/theme-y2k/src/index.ts';
import * as themeChocolate from '../../../../../packages/theme-chocolate/src/index.ts';

// Every core component subpath (`@syntrofic/core/Button`, …). Eager: the
// barrel above already pulls the full library into the preview bundle, so the
// glob adds only the per-module namespace objects, not extra code.
const componentModules = import.meta.glob<Record<string, unknown>>(
  '../../../../../packages/core/src/components/*/index.ts',
  {eager: true},
);

function componentKeyFromPath(path: string): string | null {
  const match = /\/components\/([^/]+)\/index\.ts$/.exec(path);
  return match ? `@syntrofic/core/${match[1]}` : null;
}

export const scope: Record<string, Record<string, unknown>> = {
  vue: vueModule as Record<string, unknown>,
  '@syntrofic/core': coreBarrel as Record<string, unknown>,
  '@syntrofic/core/theme': coreTheme as Record<string, unknown>,
  '@syntrofic/core/utils': coreUtils as Record<string, unknown>,
  '@syntrofic/core/composables': coreComposables as Record<string, unknown>,
  '@syntrofic/core/hooks': coreComposables as Record<string, unknown>,
  '@syntrofic/core/i18n': coreI18n as Record<string, unknown>,
  '@syntrofic/core/motion': coreMotion as Record<string, unknown>,
  '@syntrofic/lab': labBarrel as Record<string, unknown>,
  '@syntrofic/charts': chartsBarrel as Record<string, unknown>,
  '@syntrofic/richtext': richtextBarrel as Record<string, unknown>,
  '@syntrofic/vega': vegaBarrel as Record<string, unknown>,
  '@syntrofic/theme-neutral': themeNeutral as Record<string, unknown>,
  '@syntrofic/theme-butter': themeButter as Record<string, unknown>,
  '@syntrofic/theme-stone': themeStone as Record<string, unknown>,
  '@syntrofic/theme-matcha': themeMatcha as Record<string, unknown>,
  '@syntrofic/theme-gothic': themeGothic as Record<string, unknown>,
  '@syntrofic/theme-y2k': themeY2k as Record<string, unknown>,
  '@syntrofic/theme-chocolate': themeChocolate as Record<string, unknown>,
};

for (const [path, module] of Object.entries(componentModules)) {
  const key = componentKeyFromPath(path);
  if (key != null && scope[key] == null) {
    scope[key] = module;
  }
}
