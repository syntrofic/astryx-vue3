// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/themeProps.ts

/**
 * @file themeProps.ts
 * @output themeProps / themeDataAttributes / themeDataAttributeName —— 稳定类名 + data 属性反射
 * @position 主题可覆写的公开契约。官方 theme.css 依赖这些精确的属性名与取值。
 */

import {stableClassName} from './naming';

export type ClassValue = string | number | undefined | null;
export type ClassProps = Record<string, ClassValue>;
export type ThemeDataAttributes = Record<`data-${string}`, string | undefined>;
export type ThemeProps = {class: string} & ThemeDataAttributes;

/** `themeDataAttributeName('listStyle')` → `'data-list-style'` */
export function themeDataAttributeName(prop: string): `data-${string}` {
  return `data-${prop.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}`;
}

/**
 * 从组件剩余 props 中提取调用方传入的 `data-*` 属性。
 * 调用方标签应让工具与测试可定位组件，其余未知 props 不进 DOM。
 */
export function pickDataAttributes(props: object): ThemeDataAttributes {
  const attrs: ThemeDataAttributes = {};
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('data-')) {
      attrs[key as `data-${string}`] = value as string | undefined;
    }
  }
  return attrs;
}

/**
 * 把视觉 props 反射为 `data-*` 属性（kebab-case，值为 prop 的字面值）。
 * `null`/`undefined` 不输出。
 */
export function themeDataAttributes(props?: ClassProps): ThemeDataAttributes {
  const attrs: ThemeDataAttributes = {};
  if (!props) return attrs;
  for (const [prop, value] of Object.entries(props)) {
    if (value == null) continue;
    attrs[themeDataAttributeName(prop)] = String(value);
  }
  return attrs;
}

/**
 * 组件应展开到「接收稳定类名的那个元素」上的属性。
 *
 * `themeProps('button', {variant: 'primary', size: 'sm'})`
 * → `{class: 'astryx-button', 'data-variant': 'primary', 'data-size': 'sm'}`
 */
export function themeProps(component: string, props?: ClassProps): ThemeProps {
  return {
    class: stableClassName(component),
    ...themeDataAttributes(props),
  };
}
