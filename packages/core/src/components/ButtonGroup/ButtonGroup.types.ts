// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/ButtonGroup/ButtonGroup.tsx（类型部分）

/**
 * @file ButtonGroup.types.ts
 * @output ButtonGroupProps
 * @position ButtonGroup 公共类型，与官方 .d.ts 逐条对齐。
 */

import type {VNodeChild} from 'vue';
import type {XStyle} from '../../utils';
import type {Elevation, SizeValue} from '../../utils';
import type {ButtonSize} from '../Button';
import type {ButtonGroupOrientation} from './ButtonGroupContext';

export interface ButtonGroupProps {
  children?: VNodeChild;
  className?: string;
  /**
   * Accessible label for the group (used as aria-label).
   */
  label: string;

  /**
   * Orientation of the button group.
   * @default 'horizontal'
   */
  orientation?: ButtonGroupOrientation;

  /**
   * Default size for buttons in the group.
   * Individual buttons can override this with their own `size` prop.
   * @default 'md'
   */
  size?: ButtonSize;

  /**
   * Resting elevation for the group. The connected buttons share one surface,
   * so the shadow sits on the group and lifts them together.
   * @default 'none'
   */
  elevation?: Elevation;

  /**
   * Whether all buttons in the group are disabled.
   * @default false
   */
  isDisabled?: boolean;

  /**
   * 普通 CSS 属性对象（官方 StyleXStyles 的 Vue 等价物），合并进根元素内联样式。
   */
  xstyle?: XStyle;

  /** Test ID for testing frameworks. */
  'data-testid'?: string;
}

/** `size` 的运行时合法值（供 withDefaults 与测试复用）。 */
export type ButtonGroupSize = SizeValue | ButtonSize;
