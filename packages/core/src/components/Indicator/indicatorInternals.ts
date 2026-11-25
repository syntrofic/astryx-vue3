// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/isRenderable.ts

/**
 * @file indicatorInternals.ts
 * @output `hasRenderableSlot` / `isRenderableNode`：官方 `isRenderable()` 的 Vue
 *   插槽等价物
 * @position Indicator 目录内部工具（不导出到包入口）。
 *
 * 为什么不用 `slots.default != null`：官方把 `isRenderable` 用在
 * `children={isBusy && <Spinner/>}` 这种写法上 —— 非忙时是 `false`（非 null），
 * 用 nullish 判断会进入 children 分支、把状态标记整个删掉（官方 issue #4893）。
 * Vue 的等价形态是 `<template v-if="isBusy" #default>…</template>`：非忙时插槽
 * 仍存在，但渲染出的是注释节点。因此判定必须看**渲染结果**里的节点，而不是
 * 插槽函数是否存在。
 */

import {Comment, Fragment, Text, type StyleValue, type VNode} from 'vue';

/**
 * 合并 indicator 的内联样式：`xstyle`（prop）在前、调用方 `style` 属性在后，
 * 后者覆盖前者（官方 `mergeProps(stylex.props(…, xstyle), className, style)` 的
 * class/style 优先级）。
 *
 * 返回数组而不是对象：Vue 的 `normalizeStyle` 会把数组里的字符串（模板上的
 * `style="…"`）与对象展开合并，所以「字符串 style + xstyle」也能正确合并；
 * 对象化会丢掉字符串形态。
 */
export function mergeIndicatorStyle(
  ...values: unknown[]
): StyleValue | undefined {
  const parts: StyleValue[] = [];
  for (const value of values) {
    if (value == null || value === '') continue;
    parts.push(value as StyleValue);
  }
  if (parts.length === 0) return undefined;
  if (parts.length === 1) return parts[0];
  return parts;
}


/**
 * 单个 vnode 是否“可渲染”：
 * - `null` / `undefined` → 否（Vue 正常情况下不会把它们放进数组）；
 * - 注释节点 → 否（`v-if` 为假时 Vue 用注释占位）；
 * - 空字符串 → 否；非空的空白文本仍是调用方内容；
 * - Fragment → 递归看子节点（`<template v-if>` 分组）；
 * - 其它元素/组件 → 是（与官方一样是**浅**检查：元素本身成立即可，不递归其子内容）。
 */
export function isRenderableNode(node: VNode | null | undefined): boolean {
  if (node == null) {
    return false;
  }
  if (node.type === Comment) {
    return false;
  }
  if (node.type === Text) {
    return String(node.children ?? '') !== '';
  }
  if (node.type === Fragment) {
    const children = node.children;
    return (
      Array.isArray(children) &&
      (children as unknown[]).some(child => isRenderableNode(child as VNode))
    );
  }
  return true;
}

/**
 * 插槽是否产出了可渲染内容（官方 `isRenderable(children)` 的等价物）。
 *
 * 在渲染期调用（模板里 `v-if="hasRenderableSlot(slots)"`），不要放进
 * `computed`：插槽不是响应式依赖，computed 可能不随父组件更新而失效。
 */
export function hasRenderableSlot(slots: Record<string, unknown>, name = 'default'): boolean {
  const slot = slots[name];
  if (typeof slot !== 'function') {
    return false;
  }
  const nodes = (slot as () => unknown)();
  if (!Array.isArray(nodes)) {
    return nodes != null;
  }
  return nodes.some(node => isRenderableNode(node as VNode));
}
