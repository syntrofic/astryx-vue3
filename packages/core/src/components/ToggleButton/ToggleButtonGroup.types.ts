// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/ToggleButton/ToggleButtonGroup.tsx（类型部分）

/**
 * @file ToggleButtonGroup.types.ts
 * @output ToggleButtonGroupProps / ToggleButtonGroupSingleProps /
 *   ToggleButtonGroupMultipleProps
 * @position ToggleButtonGroup 公共类型，与官方 .d.ts 逐条对齐（判别联合）。
 */

import type {VNodeChild} from 'vue';
import type {XStyle} from '../../utils';
import type {ButtonSize} from '../Button';
import type {ToggleButtonGroupOrientation} from './ToggleButtonGroupContext';

export interface ToggleButtonGroupBaseProps {
  /** Members can also be provided through the default slot. */
  children?: VNodeChild;
  /** Accessible label for the group (used as aria-label). */
  label: string;

  /**
   * Orientation of the button group.
   * @default 'horizontal'
   */
  orientation?: ToggleButtonGroupOrientation;

  /**
   * Default size for buttons in the group.
   * @default 'md'
   */
  size?: ButtonSize;

  /** Whether all buttons in the group are disabled. @default false */
  isDisabled?: boolean;

  /** 普通 CSS 属性对象（官方 StyleXStyles 的 Vue 等价物）。 */
  xstyle?: XStyle;
  className?: string;

  /** Test ID for testing frameworks. */
  'data-testid'?: string;
}

/**
 * Single-select group props.
 * Only one button can be active at a time. Clicking the active button
 * deselects it (value becomes null).
 */
export interface ToggleButtonGroupSingleProps extends ToggleButtonGroupBaseProps {
  /** Single selection mode (default). @default 'single' */
  type?: 'single';
  /** Currently selected value, or null if none selected. */
  value: string | null;
  /** Called when selection changes. */
  onChange: (value: string | null) => void;
}

/** Multi-select group props. Multiple buttons can be active simultaneously. */
export interface ToggleButtonGroupMultipleProps extends ToggleButtonGroupBaseProps {
  /** Multiple selection mode. */
  type: 'multiple';
  /** Currently selected values. */
  value: string[];
  /** Called when selection changes. */
  onChange: (value: string[]) => void;
}

/** Discriminated union of single and multiple group props. */
export type ToggleButtonGroupProps =
  | ToggleButtonGroupSingleProps
  | ToggleButtonGroupMultipleProps;

/**
 * SFC `defineProps` 使用的类型（官方 `ToggleButtonGroupProps` 的 Vue 投影）。
 *
 * 与官方联合的唯一差异：两分支的 `value` / `onChange` 放宽为可选——Vue
 * 消费方可用 `v-model:value` / `@change` 监听替代必填回调 prop（emit 经
 * vnode props 同样会调用传入的 `onChange`，见 ToggleButtonGroup.vue 注释）。
 * 分支结构与判别字段 `type` 与官方一致。
 */
export type ToggleButtonGroupRuntimeProps = ToggleButtonGroupBaseProps & (
  | {type?: 'single'; value?: string | null; onChange?: (value: string | null) => void}
  | {type: 'multiple'; value?: string[]; onChange?: (value: string[]) => void}
);
