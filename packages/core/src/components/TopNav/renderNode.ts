// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/isRenderable.ts（ReactNode 判定）

/**
 * @file renderNode.ts
 * @input 任意「可渲染值」（VNode / 组件 / 字符串 / 数字 / 数组 / 插槽）
 * @output `isRenderableValue` / `isRenderable` / `RenderNode` —— ReactNode prop 的
 *   Vue 投影：官方 ReactNode props（logo / menu / icon / headerEndContent …）
 *   在 Vue 里接受 VNode / 组件 / 文本，并统一渲染。
 * @position TopNav 家族内部工具。
 */

import {createTextVNode, defineComponent, h, isVNode, type VNodeChild} from 'vue';

/**
 * 官方 `isRenderable`：null / undefined / 布尔 / 空字符串之外都算可渲染。
 * 与官方一样是浅检查（数组/元素即使最终渲染为空也返回 true）。
 */
export function isRenderableValue(node: unknown): boolean {
  return node != null && typeof node !== 'boolean' && node !== '';
}

/** 插槽或 prop 任一提供即视为可渲染（插槽优先）。 */
export function isRenderable(
  slot: unknown,
  propValue?: unknown,
): boolean {
  return slot != null || isRenderableValue(propValue);
}

/** 把 ReactNode 投影值转成 VNodeChild；不可渲染值返回 null。 */
export function toRenderable(node: unknown): VNodeChild {
  if (!isRenderableValue(node)) return null;
  if (isVNode(node)) return node;
  if (Array.isArray(node)) {
    return node.map(item => {
      if (isVNode(item)) return item;
      if (typeof item === 'string' || typeof item === 'number') {
        return createTextVNode(String(item));
      }
      return null;
    }) as VNodeChild;
  }
  if (typeof node === 'string' || typeof node === 'number') {
    return createTextVNode(String(node));
  }
  if (typeof node === 'function') return h(node as never);
  if (
    typeof node === 'object' &&
    node !== null &&
    ('render' in node || 'setup' in node)
  ) {
    return h(node as never);
  }
  return null;
}

/**
 * `<RenderNode :node="logo" />`：官方 `{logo}` 的 Vue 投影。
 * 文本节点不额外包元素，保持 DOM 与官方一致。
 */
export const RenderNode = defineComponent({
  name: 'AstryxRenderNode',
  inheritAttrs: false,
  setup(_props, {attrs}) {
    return () => toRenderable((attrs as {node?: unknown}).node);
  },
});

export default RenderNode;
