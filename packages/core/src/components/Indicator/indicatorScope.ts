// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file indicatorScope.ts
 * @input 无
 * @output `data-astryx-indicator-scope` 标记（官方 `indicatorScope` 的 Vue 等价物）
 * @position 宿主组件（复选框行、单选项行）与 indicator 之间唯一的交互态通道。
 *
 * 官方 `indicatorScope` 是 StyleX `defineMarker()`：宿主把 marker 类打在
 * 「hover/focus 应该驱动 indicator 变色」的那个元素上，indicator 的 CSS 用
 * `stylex.when.ancestor(':hover', indicatorScope)` 读它，于是交互态留在 CSS、
 * 不必作为 prop 穿过组件树；不该让 hover 染色 indicator 的宿主（菜单行）不
 * 打这个标记即可。宿主只在启用时打标记，禁用控件因此没有 hover 反馈。
 *
 * Vue 版用私有 data 属性承载同一语义（私有属性命名与 `data-astryx-press`
 * 一致，见 `theme/privateAttributes.ts`）：
 *
 * ```vue
 * <div v-bind="indicatorScope">…<Indicator type="checkbox" state="checked" /></div>
 * ```
 *
 * 值不参与选择器（只判断属性存在），与 StyleX marker 的语义等价。
 */

/** indicator 祖先标记的属性名。CSS 侧按字面量引用（见 Indicator 目录样式）。 */
export const INDICATOR_SCOPE_ATTRIBUTE = 'data-astryx-indicator-scope';

/** Shared by the enabled hosts so hover works even before hydration. */
export const indicatorScopeClass = 'astryx-indicator__scope';

/**
 * 展开到「holder」元素上的属性。
 *
 * @example
 * ```vue
 * <div v-bind="indicatorScope">…</div>
 * ```
 */
export const indicatorScope = {
  [INDICATOR_SCOPE_ATTRIBUTE]: '',
} as const;
