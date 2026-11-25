// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Text/Text.tsx（模块级 resolver）

/**
 * @file resolvers.ts
 * @output defaultColorByType / resolveStyleType / resolveStyleColor + 内置枚举集合
 * @position Text 与 Heading 共享的解析逻辑。
 *
 * 官方这些函数与 `defaultColorByType` 定义在 Text.tsx（resolveStyleColor 还从
 * Text.tsx 具名导出，供 Heading 复用）。Vue SFC 的 `<script setup>` 不能具名导出，
 * 因此逐字拆到本模块（模块归属仍是 Text，官方 import 图保持不变）。
 */

import type {BuiltinTextColor, BuiltinTextType, TextColor, TextType} from './Text.types';

/** 官方 colorStyles / sizeByTypeStyles / defaultWeightByTypeStyles 的 key 集合。 */
export const BUILTIN_TEXT_TYPES: ReadonlySet<BuiltinTextType> = new Set([
  'body',
  'large',
  'label',
  'supporting',
  'code',
  'display-1',
  'display-2',
  'display-3',
  'inherit',
]);

/** 官方 colorStyles 的 key 集合（用于 custom color → primary 基线回退）。 */
export const BUILTIN_TEXT_COLORS: ReadonlySet<BuiltinTextColor> = new Set([
  'primary',
  'secondary',
  'disabled',
  'placeholder',
  'accent',
  'inherit',
]);

// Default color by text type — custom types fall back to 'primary'
export const defaultColorByType: Record<string, TextColor> = {
  body: 'primary',
  large: 'primary',
  label: 'primary',
  supporting: 'secondary',
  code: 'primary',
  'display-1': 'primary',
  'display-2': 'primary',
  'display-3': 'primary',
  inherit: 'inherit',
};

/**
 * Resolve the baseline style type for a text type.
 * Custom (theme-defined) types fall back to 'body' for baseline styles;
 * their visual treatment comes from theme CSS overrides (.astryx-text[data-type]).
 */
export function resolveStyleType(type: TextType): BuiltinTextType {
  return BUILTIN_TEXT_TYPES.has(type as BuiltinTextType)
    ? (type as BuiltinTextType)
    : 'body';
}

/**
 * Resolve the baseline color. Built-in colors map to their own color style;
 * custom (theme-defined) colors fall back to the `primary` baseline — their
 * actual color comes from theme CSS (.astryx-text[data-color] / .astryx-heading[data-color]).
 *
 * Exported so Heading applies the same custom-color fallback as Text.
 */
export function resolveStyleColor(color: TextColor): BuiltinTextColor {
  return BUILTIN_TEXT_COLORS.has(color as BuiltinTextColor)
    ? (color as BuiltinTextColor)
    : 'primary';
}
