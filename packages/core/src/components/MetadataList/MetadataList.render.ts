// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/MetadataList/MetadataList.tsx +
// MetadataListItem.tsx 的渲染辅助（Vue 插槽 VNode 与 ReactNode prop 的桥接）。

/**
 * @file MetadataList.render.ts
 * @input Vue 插槽节点数组 / ReactNode 形态的单个值（文本、VNode、组件）
 * @output isRenderable / collectChildren / NodeContent
 * @position MetadataList 目录内部件（两个 SFC 共用；组件目录之间不互相 import
 *   私有文件，见 docs/02 §1）。
 *
 * 为什么需要 NodeContent：
 * - 官方 `children: ReactNode` / `title: ReactNode` / `icon: ReactNode` 在 Vue 里
 *   既可能是默认插槽，也可能是 prop（文本/VNode/组件）。模板无法把「VNode 对象」
 *   直接渲染为节点，因此用一个 render 函数组件做桥接（与 OverflowList 的
 *   RenderChild 同一做法）。
 * - `children` 的切片（maxNumOfItems）必须在 VNode 层完成（官方
 *   `Children.toArray`），因此插槽节点先收集再按需渲染。
 */

import {
  Comment,
  Fragment,
  Text,
  cloneVNode,
  defineComponent,
  h,
  isVNode,
  type Component,
  type VNode,
} from 'vue';

/** 官方 `isRenderable`：null / undefined / boolean / 空字符串不渲染（`0` 渲染）。 */
export function isRenderable(value: unknown): boolean {
  return value != null && typeof value !== 'boolean' && value !== '';
}

/** ReactNode 是否需要用 render 函数渲染（而非直接当文本）。 */
export function isNodeValue(value: unknown): boolean {
  return (
    isVNode(value) ||
    typeof value === 'function' ||
    (typeof value === 'object' && value !== null)
  );
}

/**
 * 官方 `Children.toArray(children)` 的 Vue 等价物：摊平 Fragment、丢掉注释与
 * null/undefined 节点（React 会丢弃 null/boolean children），保留文本。
 */
export function collectChildren(nodes: readonly VNode[] | undefined): VNode[] {
  const out: VNode[] = [];
  for (const node of nodes ?? []) {
    if (node == null) continue;
    if (node.type === Comment) continue;
    if (node.type === Fragment && Array.isArray(node.children)) {
      out.push(...collectChildren(node.children as VNode[]));
      continue;
    }
    out.push(node);
  }
  return out;
}

/**
 * 渲染一个 ReactNode 形态的值：文本 → 文本节点；VNode → clone 后渲染；
 * 组件 → h(component)；其余（null/boolean）→ 不渲染。
 *
 * clone 是必须的：同一个 VNode 不能在同一棵树上出现两次（MetadataList 的
 * 「收起/展开」与 MetadataListItem 的 icon 槽都可能重复使用节点）。
 */
export const NodeContent = defineComponent({
  name: 'MetadataListContent',
  props: {
    node: {type: null, required: true},
  },
  setup(props) {
    return () => {
      const node = props.node as unknown;
      if (!isRenderable(node)) return null;
      if (typeof node === 'string') return node;
      if (typeof node === 'number') return String(node);
      if (isVNode(node)) {
        return cloneVNode(node as VNode);
      }
      if (typeof node === 'function' || typeof node === 'object') {
        return h(node as Component);
      }
      // 其它（bigint/symbol 等）按文本处理，与 React 写进 DOM 的结果一致。
      return String(node);
    };
  },
});

/** 供两个 SFC 复用：是否为纯文本（插槽内容判定用，语义同 React 的字符串 child）。 */
export function isTextVNode(node: VNode | null | undefined): boolean {
  if (node == null) return true;
  return node.type === Text || node.type === Comment;
}
