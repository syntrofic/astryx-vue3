// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/naming.ts —— 命名空间唯一事实来源。

/**
 * @file naming.ts
 * @output 集中管理所有对外可见的命名表面：CSS 类名、data 属性、CSS 自定义属性、CSS 级联层名。
 * @position 运行时（组件、主题生成）与工具脚本共用的唯一来源。
 */

/** 所有对外可见表面（类名、主题 data 属性、CSS 自定义属性）的命名空间前缀。 */
export const NAMESPACE = 'astryx';

/** 稳定组件类名前缀，不含尾随连字符。 */
export const classPrefix = NAMESPACE;

/** data 属性命名空间段：`data-astryx-theme` 中的 `astryx`。 */
export const dataAttrNamespace = NAMESPACE;

/** CSS 自定义属性命名空间段：`--astryx-card-padding` 中的 `astryx`。 */
export const cssVarNamespace = NAMESPACE;

/** 构建稳定组件类名：`stableClassName('button')` → `'astryx-button'`。 */
export function stableClassName(component: string): string {
  return `${classPrefix}-${component}`;
}

/** 构建当前命名空间下的 `data-*` 属性名：`dataAttr('theme')` → `'data-astryx-theme'`。 */
export function dataAttr(name: string): `data-${string}` {
  return `data-${dataAttrNamespace}-${name}`;
}

/** 构建当前命名空间下的 CSS 自定义属性名：`cssVar('card-padding')` → `'--astryx-card-padding'`。 */
export function cssVar(name: string): string {
  return `--${cssVarNamespace}-${name}`;
}
