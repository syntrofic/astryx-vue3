// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/AvatarGroup/AvatarGroupOverflow.tsx（类型部分）

/**
 * @file AvatarGroupOverflow.types.ts
 * @output AvatarGroupOverflowProps
 * @position AvatarGroupOverflow 组件公共类型，与官方 `.d.ts` 逐条对齐。
 */

import type {VNodeChild} from 'vue';
import type {BaseProps} from '../../BaseProps';
import type {VueRef} from '../../composables/useMergedRefs';
import type {XStyle} from '../../utils';

/**
 * 官方 `AvatarGroupOverflowProps` 的 Vue 映射。
 *
 * `children`（自定义计数字符串）→ **默认插槽**。
 */
export interface AvatarGroupOverflowProps extends /* @vue-ignore */ Omit<BaseProps<HTMLElement>, 'onClick'> {
  className?: string;
  children?: VNodeChild;
  /** Receives the native button or span. */
  elementRef?: VueRef<HTMLElement>;
  /** 溢出（未显示）头像数量。用于默认 `+N` 文案与无障碍标签。 */
  count: number;

  /**
   * 点击溢出指示器时的回调。提供后指示器渲染为可聚焦的 `<button>`；
   * 否则是静态 `<span role="img">`。
   */
  onClick?: () => void;

  /**
   * 布局自定义样式（官方 StyleXStyles → Vue 普通 CSS 对象/数组，ADR-5）。
   */
  xstyle?: XStyle;
}
