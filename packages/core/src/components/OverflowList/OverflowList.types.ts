// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/OverflowList/OverflowList.tsx（类型部分）

import type {CSSProperties, VNode, VNodeChild} from 'vue';
import type {SpacingStep, XStyle} from '../../utils';

/** 官方 `OverflowItem`：被收起的一个子项及其原始索引。 */
export interface OverflowItem {
  child: VNode;
  index: number;
  key: unknown;
}

/** 官方 `OverflowListProps` 的 Vue 映射（BaseProps 走 attrs 透传）。 */
export interface OverflowListProps {
  /** 子项（每个应为单个元素）。默认插槽。 */
  children?: VNodeChild;
  /** 子项间距（spacing step），默认 2。 */
  gap?: SpacingStep;
  /** 至少显示的子项数，默认 0。 */
  minVisibleItems?: number;
  /** 最多显示的子项数（即使全部能放下），默认 undefined。 */
  maxVisibleItems?: number;
  /** 换行行数上限（未知高度假设）；undefined / 1 = 单行，默认 undefined。 */
  maxRows?: number;
  /** 从哪一端收起，默认 `'end'`。 */
  collapseFrom?: 'start' | 'end';
  /** 用于溢出计算的观测元素，默认 `'observeSelf'`。 */
  behavior?: 'observeParent' | 'observeSelf';
  /**
   * 溢出指示器（React render prop）。Vue 映射：`#overflow` 作用域插槽，
   * 槽参数为 `OverflowItem[]`（与官方回调参数一致）。
   */
  overflowRenderer?: (overflowItems: OverflowItem[]) => VNodeChild;
  /** 收起项变化回调（官方 onOverflowChange）。Vue：`@overflow-change` 事件。 */
  onOverflowChange?: (overflowItems: OverflowItem[]) => void;
  /** 普通 CSS 属性对象（ADR-5）。 */
  xstyle?: XStyle;
  className?: string;
  style?: CSSProperties;
}
