// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/isRenderable.ts + ReactNode 投影

/**
 * @file renderNode.ts
 * @input 任意可渲染值（VNode / 组件 / 文本 / 数组）
 * @output `isRenderableValue` / `RenderNode` —— MobileNav 头部 ReactNode 的 Vue 投影
 * @position MobileNav 内部工具（与 TopNav/renderNode.ts 同源，组件目录禁止互相
 *   import 私有文件，故各目录各自持有一份）。
 */

import {createTextVNode, defineComponent, h, isVNode, type VNodeChild} from 'vue';

/** 官方 `isRenderable` 的浅判定。 */
export function isRenderableValue(node: unknown): boolean {
  return node != null && typeof node !== 'boolean' && node !== '';
}

/** 把 ReactNode 投影值转成 VNodeChild。 */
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
  if (typeof node === 'object' && node !== null && ('render' in node || 'setup' in node)) {
    return h(node as never);
  }
  return null;
}

/** `<RenderNode :node="header" />`。 */
export const RenderNode = defineComponent({
  name: 'AstryxMobileNavRenderNode',
  inheritAttrs: false,
  setup(_props, {attrs}) {
    return () => toRenderable((attrs as {node?: unknown}).node);
  },
});

export default RenderNode;
