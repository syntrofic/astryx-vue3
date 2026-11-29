// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Stack/StackItem.tsx 与 src/Stack/stackItem.stylex.ts（类型部分）

/**
 * @file StackItem.types.ts
 * @output StackItemProps / StackItemSize / StackItemCrossAlignSelf
 * @position StackItem 组件公共类型，与官方 .d.ts 逐条对齐。
 */

import type {Component} from 'vue';
import type {XStyle} from '../../utils';

/** 交叉轴对齐覆盖值（官方 `crossAlignSelfStyles` 的键）。 */
export type StackItemCrossAlignSelf = 'center' | 'end' | 'start' | 'stretch';

/**
 * 项目在 Stack 内的尺寸行为（官方 `sizeStyles` 的键）。
 * - `static`：使用自身固有尺寸，不增不缩（默认，`flex-grow: 0; flex-shrink: 0`）
 * - `fill`：填满剩余空间（`flex-grow: 1`）
 */
export type StackItemSize = 'fill' | 'static';

/**
 * 官方 `StackItemProps` 的 Vue 映射。
 *
 * 官方 `BaseProps<HTMLElement>` 上的 `style` / `id` / `aria-*` /
 * `data-*` / 原生事件在 Vue 里走 attrs 透传（ADR-5）；`ref` 由模板 ref +
 * `defineExpose({el})` 承接。
 */
export interface StackItemProps {
  /** Additional class names applied to the rendered element. */
  className?: string;
  /**
   * 覆盖 Stack 设置的默认交叉轴对齐（VStack 为水平、HStack 为垂直）。
   */
  crossAlignSelf?: StackItemCrossAlignSelf;

  /**
   * 项目在 Stack 内的尺寸行为。
   * @default 'static'
   */
  size?: StackItemSize;

  /**
   * 开启滚动溢出（`overflow: auto`）。StackItem 已带 flex `min-height: 0` /
   * `min-width: 0` 重置，因此 `<StackItem size="fill" isScrollable>` 就是完整
   * 的滚动区。
   *
   * 与官方一致：`div` / `span` 元素内容溢出时补 `role="group"` 与名称
   * （`useScrollRegionProps` 客户端测量；caller 的 `aria-label` 优先，否则为
   * 译文 "Content"）。其它元素类型保留自身 role，不参与测量。
   * @default false
   */
  isScrollable?: boolean;

  /**
   * 渲染的元素类型。
   * @default 'div'
   */
  as?: string | Component;

  /**
   * 布局自定义样式（外边距、定位、尺寸）。官方是 StyleXStyles；Vue 版接受
   * 普通 CSS 属性对象或数组，合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}
