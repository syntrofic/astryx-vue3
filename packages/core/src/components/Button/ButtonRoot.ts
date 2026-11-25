// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ButtonRoot.ts
 * @input hasLayer（是否渲染官方兄弟层）/ stableShape（是否保持 Fragment 根形态）
 *   + 默认插槽（根元素）+ layer 插槽（tooltip 层）
 * @output 渲染函数组件：无 tooltip 时返回**单个根 vnode**；有 tooltip 时返回
 *   `[根元素, 层]` 的 Fragment（与官方 React `<>element, tooltip</>` 同构）
 * @position Button 内部；唯一职责是让 Button 的 DOM 根形态按需切换。
 *
 * 为什么需要它：官方 Button 的返回值是 Fragment —— `<button>` + `useTooltip` 的
 * 惰性层（SSR 只输出 `<template>` 哨兵）。Vue SFC 的模板一旦写两个根节点就**永远**
 * 编译成 Fragment，即使第二个节点是 `v-if` 的占位；那会让所有「以 Button 为唯一根」
 * 的包装组件（IconButton / ToggleButton / 各 ClearButton…）在 @vue/test-utils 下
 * 失去单根语义（`wrapper.attributes()` / `wrapper.trigger()` 失效）。
 * 用渲染函数按需返回即可：无 tooltip 时保持单根契约（绝大多数调用方），
 * 有 tooltip 时与官方一样是 Fragment（额外的元素只在 tooltip 分支出现）。
 *
 * `stableShape`：这次挂载一旦渲染过 tooltip 层就保持 Fragment 形态。官方是「永远
 * Fragment」，tooltip 增删只增删兄弟哨兵；若每次增删都切换根形态，Vue 会卸载重建
 * 根元素（按钮 DOM 身份与焦点丢失）。保持 Fragment 后增删只 patch 兄弟节点，
 * 与官方一致（`Button.vue` 用 `stableRootShape` 传入）。
 */

import {Comment, defineComponent, Text, type VNode} from 'vue';

/** 丢弃插槽里的注释 / 空白文本 vnode（模板注释会作为 Comment vnode 出现）。 */
function meaningful(nodes: VNode[]): VNode[] {
  return nodes.filter(node => {
    if (node.type === Comment) return false;
    if (node.type === Text) {
      return String(node.children ?? '').trim() !== '';
    }
    return true;
  });
}

export const ButtonRoot = defineComponent({
  name: 'AstryxButtonRoot',
  props: {
    /** 是否渲染 layer 插槽（官方 `{tooltip ? tooltipHook.renderTooltip(tooltip) : null}`）。 */
    hasLayer: {type: Boolean, default: false},
    /** 是否保持 Fragment 根形态（挂载后曾经渲染过 tooltip 层）。 */
    stableShape: {type: Boolean, default: false},
  },
  setup(props, {slots}) {
    return (): VNode | VNode[] => {
      const main = meaningful((slots.default?.() ?? []) as VNode[]);
      const root: VNode | undefined = main[0];
      if (!props.stableShape) {
        if (root == null) return [];
        return main.length === 1 ? root : main;
      }
      const layers: VNode[] = props.hasLayer
        ? meaningful((slots.layer?.() ?? []) as VNode[])
        : [];
      if (root == null) return layers;
      return main.length === 1 ? [root, ...layers] : [...main, ...layers];
    };
  },
});
