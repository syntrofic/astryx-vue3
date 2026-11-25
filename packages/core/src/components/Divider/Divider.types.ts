// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Divider/Divider.tsx 与 src/Divider/index.ts（类型部分）

/**
 * @file Divider.types.ts
 * @output DividerProps / DividerVariant / DividerVariantMap
 * @position Divider 组件公共类型，与官方 .d.ts 逐条对齐。
 */

import type {VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

/**
 * Divider 变体映射（可扩展）。
 *
 * 主题包可通过 TypeScript 模块增强追加变体：
 * ```ts
 * declare module '@syntrofic/core/Divider' {
 *   interface DividerVariantMap {
 *     accent: true;
 *   }
 * }
 * ```
 */
export interface DividerVariantMap {
  subtle: true;
  strong: true;
}

/** 分隔线的视觉变体：`subtle`（默认，`--color-border`）/ `strong`（`--color-border-emphasized`）。 */
export type DividerVariant = keyof DividerVariantMap;

/**
 * 官方 `DividerProps` 的 Vue 映射。
 *
 * 官方 `BaseProps<HTMLDivElement>` 上的 `className` / `style` / `id` / `aria-*` /
 * `data-*` / 原生事件在 Vue 里走 attrs 透传（ADR-5）；`ref` 由模板 ref +
 * `defineExpose({el})` 承接。
 *
 * `label` 的官方类型是 `ReactNode`：Vue 版文本/数字走同名 prop，任意节点用
 * `#label` 插槽（插槽优先于 prop）。
 */
export interface DividerProps {
  className?: string;
  /**
   * 分隔线方向。
   * @default 'horizontal'
   */
  orientation?: 'horizontal' | 'vertical';

  /**
   * 居中显示在分隔线上的可选标签。数字 `0` 会保留；`null`、布尔值与空字符串
   * 不渲染标签。复杂内容用 `#label` 插槽。
   */
  label?: VNodeChild;

  /**
   * 分隔线的视觉粗细。
   * - `subtle`：`--color-border`（默认）
   * - `strong`：`--color-border-emphasized`
   * @default 'subtle'
   */
  variant?: DividerVariant;

  /**
   * 让分隔线逃出父容器的 padding（负边距延伸到容器边缘）。
   * @default false
   */
  isFullBleed?: boolean;

  /**
   * 布局自定义样式（外边距、定位、尺寸）。官方是 StyleXStyles；Vue 版接受
   * 普通 CSS 属性对象或数组，合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}
