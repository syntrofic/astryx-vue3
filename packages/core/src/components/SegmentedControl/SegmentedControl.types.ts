// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/SegmentedControl/SegmentedControl.tsx

/** @file SegmentedControl.types.ts */

import type {XStyle} from '../../utils';
import type {SegmentedControlLayout, SegmentedControlSize} from './SegmentedControlContext';

export interface SegmentedControlProps {
  className?: string;
  onKeyDown?: (event: KeyboardEvent) => void;
  onFocus?: (event: FocusEvent) => void;
  onBlur?: (event: FocusEvent) => void;
  /** 当前选中值（受控）。 */
  value: string;
  /** 选中变化回调；也可用 `v-model:value`（`update:value`）。 */
  onChange?: (value: string) => void;
  /** radio group 的无障碍名称（只作为 aria-label，不参与视觉）。 */
  label: string;
  /** 尺寸。@default 'md' */
  size?: SegmentedControlSize;
  /** 布局：hug 收缩内容宽度 / fill 等分撑满容器。@default 'hug' */
  layout?: SegmentedControlLayout;
  /** 整组禁用。@default false */
  isDisabled?: boolean;
  /** 整组禁用原因（悬停或键盘聚焦时显示）。 */
  disabledMessage?: string;
  /** 自定义内联样式。 */
  xstyle?: XStyle;
}
