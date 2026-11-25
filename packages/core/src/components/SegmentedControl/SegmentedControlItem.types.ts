// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/SegmentedControl/SegmentedControlItem.tsx

/** @file SegmentedControlItem.types.ts */

import type {Component, VNode} from 'vue';
import type {XStyle} from '../../utils';

export interface SegmentedControlItemProps {
  /** 该分段的唯一值（与父组件 value 匹配）。 */
  value: string;
  /** 无障碍标签；isLabelHidden 时作为 aria-label。 */
  label: string;
  /** 是否视觉隐藏标签（仅显示 icon）。@default false */
  isLabelHidden?: boolean;
  /** label 前的图标（默认插槽 #icon 优先）。 */
  icon?: Component | VNode | string | number | null;
  /** 单个分段禁用（选中分段仍保留组的 Tab stop）。@default false */
  isDisabled?: boolean;
  /** 点击回调；调用 preventDefault() 可阻止选中。 */
  onClick?: (event: MouseEvent) => void;
  /** 自定义内联样式。 */
  xstyle?: XStyle;
}
