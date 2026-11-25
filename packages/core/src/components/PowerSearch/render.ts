// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Icon/renderIconSlot.tsx 的 Vue 等价物
//         + BaseTypeahead 的 toVNodeContent 语义

/**
 * @file render.ts
 * @input 官方内容型取值（ReactNode / IconType）
 * @output 渲染为 Vue VNode 的辅助函数与 `<PowerSearchContent>` 渲染组件
 * @position PowerSearch 目录内部工具（startIcon / endContent / field.icon /
 *   entity token 图标等共用的内容渲染）。
 */

import {
  defineComponent,
  Fragment,
  h,
  isVNode,
  type Component,
  type VNode,
} from 'vue';
import {Icon} from '../Icon';
import type {IconName} from '../Icon';

/** 内容型取值 → VNode / 文本（字符串/数字原样输出为文本节点，组件实例化）。 */
export function toVNodeContent(value: unknown): VNode | string | null {
  if (value == null || typeof value === 'boolean' || value === '') return null;
  if (isVNode(value)) return value as VNode;
  if (Array.isArray(value)) return h(Fragment, null, value.map(toVNodeContent));
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint') {
    return String(value);
  }
  if (typeof value === 'function' || typeof value === 'object') {
    return h(value as Component);
  }
  return null;
}

/**
 * 官方 `renderIconSlot(startIcon, {size:'sm', color:'secondary'})`：
 * 语义图标名（字符串）→ `<Icon icon=... size="sm" color="secondary" />`；
 * 其余内容原样渲染。
 */
export function renderIconSlot(content: unknown): VNode | string | null {
  if (typeof content === 'string') {
    return h(Icon, {
      icon: content as IconName,
      size: 'sm',
      color: 'secondary',
    });
  }
  return toVNodeContent(content);
}

/** 模板里使用的内容渲染器（等价 `<Rendered :content="…" />`）。 */
export const PowerSearchContent = defineComponent({
  name: 'PowerSearchContent',
  props: {content: {type: null, default: null}},
  setup(props) {
    return () => toVNodeContent((props as {content: unknown}).content);
  },
});
