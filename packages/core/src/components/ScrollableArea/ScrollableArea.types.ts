// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/ScrollableArea/ScrollableArea.tsx（类型部分）

/**
 * @file ScrollableArea.types.ts
 * @output ScrollableAreaProps / ScrollableAreaStickyContainment
 * @position ScrollableArea 组件公共类型，与官方 .d.ts 逐条对齐。
 */

import type {SizeValue, SpacingStep, XStyle} from '../../utils';
import type {ScrollAxis, ScrollOverscroll, ScrollStickyContainment} from '../../composables/useScrollableArea';

/** 内容不溢出时是否仍作为 Sticky 的 containing boundary（官方 re-export）。 */
export type ScrollableAreaStickyContainment = ScrollStickyContainment;

/**
 * 官方 `ScrollableAreaProps` 的 Vue 映射。
 *
 * 官方 `BaseProps<HTMLDivElement>` 上 omits 了 `aria-label` / `children` / `role` /
 * `tabIndex`：这几个属性由组件行为独占（`role`/`aria-label` 来自 `label`/`role`，
 * `tabIndex` 由「是否有效可滚动」驱动）。
 */
export interface ScrollableAreaProps {
  /** Additional class name on the native scroll viewport. */
  className?: string;

  /**
   * 允许滚动的逻辑轴。
   * @default 'block'
   */
  axis?: ScrollAxis;

  /** viewport 进入 tab 序时的可访问名（**必填**）。 */
  label: string;

  /**
   * 具名 viewport 的语义。
   * 普通滚动容器保持缺省 `group`；只有足够重要、应出现在读屏 landmark 导航里的
   * 区域才用 `region`（每个 region 都会增加一个导航项）。
   * @default 'group'
   */
  role?: 'group' | 'region';

  /**
   * 有效轴到达边缘后是否继续把滚动手势交给祖先。
   * @default 'allow'
   */
  overscroll?: ScrollOverscroll;

  /** viewport 宽度；数字按 px 解释。 */
  width?: SizeValue;

  /** viewport 高度；数字按 px 解释。 */
  height?: SizeValue;

  /** viewport 最大宽度。 */
  maxWidth?: SizeValue;

  /** viewport 最小高度。 */
  minHeight?: SizeValue;

  /**
   * 内容恰好放下时是否仍故意保留 CSS Sticky 的 containing boundary。
   * @default 'whenScrollable'
   */
  stickyContainment?: ScrollableAreaStickyContainment;

  /**
   * 内容盒四边 padding（spacing 刻度：0、0.5、1、1.5、2、3、4、5、6、8、10）。
   * @default 0
   */
  padding?: SpacingStep;

  /** 行内轴内容 padding 覆盖。 */
  paddingInline?: SpacingStep;

  /** 行内起始边内容 padding 覆盖。 */
  paddingInlineStart?: SpacingStep;

  /** 行内结束边内容 padding 覆盖。 */
  paddingInlineEnd?: SpacingStep;

  /** 块轴内容 padding 覆盖。 */
  paddingBlock?: SpacingStep;

  /** 块轴起始边内容 padding 覆盖。 */
  paddingBlockStart?: SpacingStep;

  /** 块轴结束边内容 padding 覆盖。 */
  paddingBlockEnd?: SpacingStep;

  /**
   * 让 viewport 逃逸继承的容器 padding（不影响内容 padding）。
   * @default false
   */
  isFullBleed?: boolean;

  /**
   * viewport 的尺寸 / 原生滚动条表现覆写。官方是 StyleXStyles；Vue 版接受普通
   * CSS 属性对象或数组（ADR-5），合并进 viewport 内联样式。
   */
  xstyle?: XStyle;
}
