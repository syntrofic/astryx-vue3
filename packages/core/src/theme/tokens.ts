// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/theme/tokens.ts

/**
 * @file tokens.ts
 * @input DefinedTheme 对象与令牌名
 * @output 服务端安全的令牌辅助函数：解析主题值、构造 CSS var 引用
 * @position 公开主题工具；支撑 useTheme 与外部样式库适配
 *
 * 无需 React hook 即可取得 Astryx 令牌值：构建期主题适配器、图表配置、
 * canvas/SVG 渲染、测试，或供其它样式库使用的普通 JS 主题对象。
 *
 * 派生令牌可以引用其它令牌（`var(--color-accent)`）并使用 CSS 颜色函数
 * （`color-mix`）。解析器会沿主题的引用图迭代求值，调用方拿到具体原始值，
 * 而不是 CSS 表达式。
 *
 * SYNC: When modified, update:
 * - /packages/core/src/theme/useTheme.ts
 * - /packages/core/src/theme/tokenReferences.ts (the `var()` resolver)
 * - /packages/core/src/theme/tokenValues.ts (one value per mode, color functions)
 * - /packages/core/src/theme/index.ts
 */

import {tokenDefaults, type DefinedTheme, type TokenName} from './defineTheme';
import {generatedScopedStatusRoleDefaults} from './statusRoleDefaults';
import {resolvedAdaptationRules} from './themeAdaptations';
import {resolveTokenReferences} from './tokenReferences';
import {
  evaluateColorFunctions,
  resolveDefaultTokens,
  resolveXDSTokenValue,
  type ResolvedThemeMode,
} from './tokenValues';

export type {ResolvedThemeMode} from './tokenValues';

/** Options for resolving all tokens from a theme object. */
export interface ResolveThemeTokensOptions {
  /** Effective mode to resolve. Pass an explicit value; this helper does not read media queries. */
  mode: ResolvedThemeMode;
}

/** Options for resolving one token from a theme object. */
export interface ResolveThemeTokenOptions extends ResolveThemeTokensOptions {
  /** Value to return when the token name is unknown. Defaults to an empty string. */
  fallback?: string;
}

/**
 * Return a CSS custom property reference for an Astryx token name.
 *
 * Useful for non-StyleX styling-library configs (Panda, Chakra, MUI,
 * Emotion, styled-components, UnoCSS, CSS Modules) where the value should
 * stay connected to the active Astryx theme through the CSS cascade.
 *
 * @example
 * ```ts
 * const theme = {
 *   colors: {
 *     text: tokenVar('--color-text-primary'),
 *     surface: tokenVar('--color-background-surface'),
 *   },
 * };
 * ```
 */
export function tokenVar(name: TokenName | (string & {})): string {
  return `var(${name})`;
}

/** Flat map of every known Astryx token name to its `var(--token-name)` reference. */
export const tokenVars: Record<TokenName, string> = Object.fromEntries(
  Object.keys(tokenDefaults).map(name => [name, tokenVar(name)]),
) as Record<TokenName, string>;

/**
 * Resolve all Astryx token values for a theme and effective color mode.
 *
 * The result starts with `tokenDefaults`, applies `theme.tokens`, then
 * reapplies `theme.__inputTokens` when available so explicit tuple overrides
 * retain their original light/dark sides instead of relying on CSS parsing.
 * A final pass resolves any `var()` references between tokens and evaluates
 * the CSS color functions the theme generator emits (e.g. `color-mix`), so
 * derived tokens like `--color-text-accent` return concrete values rather than
 * `var(--color-accent)`. This mirrors the token resolution used by
 * `useTheme()` but does not need React context or media queries.
 *
 * Pass `theme` as null/undefined to resolve defaults only.
 */
export function resolveThemeTokens(
  theme: DefinedTheme | null | undefined,
  options: ResolveThemeTokensOptions,
): Record<string, string> {
  const {mode} = options;
  const resolved: Record<string, string> = {};

  if (theme == null) {
    return resolveDefaultTokens(mode);
  }

  for (const [key, value] of Object.entries(tokenDefaults)) {
    resolved[key] = resolveXDSTokenValue(value, mode);
  }

  // A theme's local tokens resolve its references to them, then leave the
  // result: they are theme-local names, not Astryx tokens.
  const localKeys = new Set(Object.keys(theme.localTokens ?? {}));
  for (const [key, value] of Object.entries(theme.localTokens ?? {})) {
    resolved[key] = resolveXDSTokenValue(value, mode);
  }

  // Status roles the theme leaves unset resolve as its generated root CSS
  // declares them (architecture:theme-compilation INV16 and INV17), so
  // JavaScript and CSS agree (architecture:theme-tokens INV6).
  for (const [key, value] of generatedScopedStatusRoleDefaults(
    theme.tokens,
    theme.localTokens,
    resolvedAdaptationRules(theme),
  )) {
    resolved[key] = resolveXDSTokenValue(value, mode);
  }

  for (const [key, value] of Object.entries(theme.tokens)) {
    resolved[key] = resolveXDSTokenValue(value, mode);
  }

  if (theme.__inputTokens) {
    for (const [key, value] of Object.entries(theme.__inputTokens)) {
      if (value !== undefined) {
        resolved[key] = resolveXDSTokenValue(value, mode);
      }
    }
  }

  return Object.fromEntries(
    Object.entries(
      resolveTokenReferences(resolved, evaluateColorFunctions),
    ).filter(([key]) => !localKeys.has(key)),
  );
}

/** Resolve one Astryx token value for a theme and effective color mode. */
export function resolveThemeToken(
  theme: DefinedTheme | null | undefined,
  name: TokenName | (string & {}),
  options: ResolveThemeTokenOptions,
): string {
  const tokens = resolveThemeTokens(theme, options);
  return tokens[name] ?? options.fallback ?? '';
}
