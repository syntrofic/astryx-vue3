// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Skeleton/Skeleton.tsx（265 行）+ index.ts（类型部分）

/**
 * @file Skeleton.types.ts
 * @output SkeletonRadius / SkeletonProps
 * @position Skeleton 组件公共类型，与官方 .d.ts 逐条对齐。
 */

import type {XStyle} from '../../utils';

/**
 * 圆角刻度（官方 `SkeletonRadius = keyof typeof radiusStyles`）：
 * - `'none'`：直角；
 * - `0`：`--radius-none`；
 * - `1`：`--radius-inner`；
 * - `2`：`--radius-element`；
 * - `3`：`--radius-container`（默认）；
 * - `4`：`--radius-container`（与 3 相同）；
 * - `'rounded'`：`--radius-full`（头像、药丸形）。
 */
export type SkeletonRadius = 'none' | 0 | 1 | 2 | 3 | 4 | 'rounded';

/**
 * 官方 `SkeletonProps` 的 Vue 映射。
 *
 * 官方 `BaseProps<HTMLDivElement>` 的 `className` / `style` / `aria-*` / `data-*` /
 * 原生事件走 Vue attrs 透传（ADR-5），这里只保留组件自身声明的 props。
 */
export interface SkeletonProps {
  'data-testid'?: string;
  className?: string;
  /**
   * 宽度。数字按像素处理，字符串按任意 CSS 值处理。
   *
   * @default '100%'
   */
  width?: number | string;

  /**
   * 高度。数字按像素处理，字符串按任意 CSS 值处理。
   *
   * @default '100%'
   */
  height?: number | string;

  /**
   * 圆角，使用设计令牌刻度。
   *
   * @default 3
   */
  radius?: SkeletonRadius;

  /**
   * 交错动画时序索引：第 n 个骨架屏的动画延迟为
   * `DELAY_TIME + STAGGER_TIME × n`（1000ms + 100ms × n）。
   * 多个骨架屏按顺序给 index 可形成波浪效果。
   *
   * @default 0
   */
  index?: number;

  /**
   * 布局自定义样式（外边距、定位、尺寸）。官方是 StyleXStyles；Vue 版接受
   * 普通 CSS 属性对象或数组，合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}
