// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/theme/themeRegistry.ts

/**
 * @file themeRegistry.ts
 * @input defineTheme()（或已构建主题包）产出的 DefinedTheme
 * @output registerTheme / getRegisteredTheme / getRegisteredThemes / resetThemes
 * @position 服务端安全的主题注册表，用于按主题名做 SSR 解析
 *
 * 无 'use client' 语义：可在 SSR 中导入。让代码按稳定主题名解析主题数据，
 * 不依赖 React context（Vue 版不依赖 provide/inject）。
 */

import {provide} from 'vue';
import {sharedWeakMap} from '../utils/sharedRealm';
import type {DefinedTheme} from './defineTheme';

// Theme definitions may hold Vue components and VNodes. Share only with Core
// copies using the same Vue runtime, as the provider contexts do.
const registries = sharedWeakMap<typeof provide, Map<string, DefinedTheme>>(
  'theme/theme-registry/vue', 1,
);
const themeRegistry = registries.get(provide) ?? new Map<string, DefinedTheme>();
registries.set(provide, themeRegistry);

/**
 * Register a defined theme under its `name`.
 *
 * Registration is idempotent and replaces any previous theme with the same
 * name. Call from app initialization, theme packages, or <Theme> to make the
 * theme available to SSR-safe resolvers by name.
 */
export function registerTheme(theme: DefinedTheme): void {
  themeRegistry.set(theme.name, theme);
}

/**
 * Return a previously registered theme by name.
 */
export function getRegisteredTheme(
  name: string | null | undefined,
): DefinedTheme | null {
  if (name == null || name === '') {
    return null;
  }
  return themeRegistry.get(name) ?? null;
}

/**
 * Return all registered themes keyed by theme name.
 */
export function getRegisteredThemes(): ReadonlyMap<string, DefinedTheme> {
  return new Map(themeRegistry);
}

/**
 * Reset the theme registry. For testing only.
 * @internal
 */
export function resetThemes(): void {
  themeRegistry.clear();
}
