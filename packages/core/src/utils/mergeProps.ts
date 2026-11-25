// Copyright (c) Meta Platforms, Inc. and affiliates.
// 基于 @astryxdesign/core@0.7.17 src/utils/mergeProps.ts 的 Vue 等价物。

/**
 * @file mergeProps.ts
 * @output cx / toStyle —— Vue 版类名与内联样式合并工具
 * @position 组件内部统一使用；替代官方的 stylex.props + mergeProps 组合。
 */

import type {CSSProperties} from 'vue';

export type ClassInput = string | number | false | null | undefined | ClassInput[] | Record<string, unknown>;

/** 类名合并（等价 clsx）：接受字符串/数组/对象条件形式。 */
export function cx(...inputs: ClassInput[]): string {
  const out: string[] = [];
  for (const input of inputs) {
    if (!input) continue;
    if (typeof input === 'string' || typeof input === 'number') {
      out.push(String(input));
    } else if (Array.isArray(input)) {
      const inner = cx(...input);
      if (inner) out.push(inner);
    } else if (typeof input === 'object') {
      for (const [key, value] of Object.entries(input)) if (value) out.push(key);
    }
  }
  return out.join(' ');
}

/** `xstyle` 接受的形式：普通 CSS 属性对象，或其数组。 */
export type XStyle = CSSProperties | CSSProperties[] | null | undefined;

/**
 * 把官方 `xstyle`（StyleX 编译产物）语义映射为普通内联样式。
 * 后者覆盖前者；返回 undefined 表示无需输出 style。
 */
export function toStyle(...inputs: (XStyle | undefined)[]): CSSProperties | undefined {
  const merged: Record<string, unknown> = {};
  let has = false;
  for (const input of inputs) {
    if (!input) continue;
    const list = Array.isArray(input) ? input : [input];
    for (const item of list) {
      if (!item) continue;
      Object.assign(merged, item);
      has = true;
    }
  }
  return has ? (merged as CSSProperties) : undefined;
}

interface PropsObject {
  class?: ClassInput;
  className?: string;
  style?: XStyle;
  [key: string]: unknown;
}

/** Compose stable classes, reflected attributes and consumer styles for v-bind. */
export function mergeProps(
  base: string | PropsObject,
  overrides?: PropsObject | string,
  classOrStyle?: string | CSSProperties,
  style?: CSSProperties,
): PropsObject {
  const first: PropsObject = typeof base === 'string' ? {class: base} : base;
  const second: PropsObject = typeof overrides === 'string' ? {class: overrides} : overrides ?? {};
  const customClass = typeof classOrStyle === 'string' ? classOrStyle : undefined;
  const customStyle = typeof classOrStyle === 'object' ? classOrStyle : undefined;
  const merged = {...first, ...second};
  const className = cx(first.class, first.className, second.class, second.className, customClass);
  const mergedStyle = toStyle(first.style, second.style, customStyle, style);
  delete merged.className;
  if (className) merged.class = className;
  else delete merged.class;
  if (mergedStyle) merged.style = mergedStyle;
  else delete merged.style;
  return merged;
}
