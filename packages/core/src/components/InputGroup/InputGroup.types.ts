// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/InputGroup/InputGroup.tsx + InputGroupText.tsx（类型部分）

/**
 * @file InputGroup.types.ts
 * @output InputGroupSize（re-export）/ InputGroupProps / InputGroupTextProps
 * @position InputGroup 家族公共类型，与官方 .d.ts 逐条对齐。
 */

import type {VNodeChild} from 'vue';
import type {BaseProps} from '../../BaseProps';
import type {VueRef} from '../../composables/useMergedRefs';
import type {XStyle} from '../../utils';
import type {InputStatus} from '../Field/types';
import type {InputGroupSize} from './InputGroupContext';

export type {InputGroupSize};

/**
 * 官方 `InputGroupProps` 的 Vue 映射。
 *
 * `style` / `id` / `aria-*` / `data-*` / 原生事件属于官方
 * `BaseProps<HTMLDivElement>`，在 Vue 里走 attrs 透传到**组容器 div**（不是 Field
 * 根）；`data-testid` 同样落到组容器。
 */
export interface InputGroupProps {
  'data-testid'?: string;
  /** Additional classes on the component element. */
  className?: string;

  /**
   * Label text for the group (required for accessibility).
   */
  label: string;

  /**
   * Whether to visually hide the label.
   * @default false
   */
  isLabelHidden?: boolean;

  /**
   * Description text displayed between the label and input group.
   */
  description?: string;

  /**
   * Whether the group is disabled.
   * @default false
   */
  isDisabled?: boolean;

  /**
   * Whether the field is optional.
   * @default false
   */
  isOptional?: boolean;

  /**
   * Whether the field is required.
   * @default false
   */
  isRequired?: boolean;

  /**
   * Default size for inputs in the group.
   * @default 'md'
   */
  size?: InputGroupSize;

  /**
   * Validation status. Its message shows below the group. The group border
   * does not change; a theme can style the row from `data-status`.
   */
  status?: InputStatus;

  /**
   * Tooltip text at the end of the label.
   */
  labelTooltip?: string;

  /**
   * 组容器自定义样式。官方 StyleXStyles；Vue 版接受普通 CSS 属性对象或数组，
   * 合并进组容器内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}

/**
 * 官方 `InputGroupTextProps` 的 Vue 映射。
 */
export interface InputGroupTextProps extends /* @vue-ignore */ BaseProps<HTMLDivElement> {
  /** Additional classes on the component element. */
  className?: string;
  /** Text or icon content. The default slot takes precedence. */
  children?: VNodeChild;
  /** Receives the native input-group cell div. */
  elementRef?: VueRef<HTMLDivElement>;

  /**
   * 自定义样式。官方 StyleXStyles；Vue 版接受普通 CSS 属性对象或数组，
   * 合并进 text 单元格内联样式。
   */
  xstyle?: XStyle;
}
