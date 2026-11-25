// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/InputGroup/groupStyles.ts（105 行）

/**
 * @file groupStyles.ts
 * @input none
 * @output inputGroupItemProps（成员标记运行时属性）/ groupStyles（组内几何类名映射）
 * @position InputGroup 子元素共享的组内样式契约：兼容输入控件、Button 加号与
 *   InputGroupText 通过它标记自己属于某个组，组边缘规则按标记定位成员。
 *
 * 运行时属性 `data-astryx-input-group-item` 在官方预构建 CSS 里逐字符存在，
 * **必须原样保留**（本文件与 InputGroupText.vue 各有一份；不要改名/加前缀）。
 *
 * 与官方的差异（登记在 docs/parity/InputGroup.md）：
 * - 官方导出 `stylex.create` 对象；Vue 版导出类名映射，声明在 InputGroup.vue 的
 *   `<style>` 里（下游控件把类加到自己的元素上，与官方「给成员加 atom 类」等价）。
 */

/**
 * The internal marker every InputGroup member sets on the element that carries
 * its group styles: compatible inputs, Button addons and InputGroupText. Not
 * public API.
 */
export const inputGroupItemProps = {
  'data-astryx-input-group-item': '',
} as const;

/**
 * 官方 groupStyles 的类名映射（Vue 侧）。
 *
 * - `inGroup`：加到组内输入控件 wrapper 上（flex:1、负 margin 接合、首尾圆角）；
 * - `buttonAddon`：加到组内 Button 加号上（高度撑满、非首尾圆角归零、焦点提升）。
 */
export const groupStyles = {
  inGroup: 'astryx-input-group__item--in-group',
  buttonAddon: 'astryx-input-group__item--button-addon',
} as const;
