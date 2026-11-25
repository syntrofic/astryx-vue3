// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Field/Field.tsx（类型部分，363 行）

/**
 * @file Field.types.ts
 * @output FieldStatusType / FieldStatusInput / FieldProps
 * @position Field 公共类型，与官方 .d.ts 逐条对齐。
 */

import type {Component, VNode} from 'vue';
import type {SizeValue, XStyle} from '../../utils';
import type {FieldStatusPlacement} from './fieldStatusPlacement';

export type FieldStatusType = 'warning' | 'error' | 'success';

/** 官方 FieldStatusInput：字段状态（类型 + 可选消息 + 可选消息 id）。 */
export interface FieldStatusInput {
  /**
   * The type of status to display.
   */
  type: FieldStatusType;
  /**
   * Optional message to display below the input.
   */
  message?: string;
  /**
   * ID for the status message element (use for aria-describedby on the input).
   */
  messageID?: string;
}

/**
 * 官方 `FieldProps` 的 Vue 映射。
 *
 * 官方 `BaseProps<HTMLDivElement>` 的 `className` / `style` / `id` / `aria-*` /
 * `data-*` / 原生事件在 Vue 里走 attrs 透传到根元素（ADR-5）。
 */
export interface FieldProps {
  /**
   * Label text for the field (always rendered for accessibility).
   */
  label: string;

  /**
   * Whether to visually hide the label and description (still accessible to screen readers).
   * @default false
   */
  isLabelHidden?: boolean;

  /**
   * Description text displayed between the label and input.
   * Hidden when isLabelHidden is true.
   */
  description?: string;

  /**
   * ID of the input element this label points AT (used as the label's
   * `htmlFor`). This is the id of the *control*, not of the label element —
   * see `labelID` for the latter.
   */
  inputID: string;

  /**
   * The `id` applied TO the label element itself (distinct from `inputID`,
   * which is the control the label points at). A grouping control
   * (radiogroup, checkbox group) references this via `aria-labelledby` to take
   * the label as its accessible name. Pair with `isGroupLabel`.
   */
  labelID?: string;

  /**
   * When the field wraps a group of controls rather than a single input, set
   * this so the label renders as a non-`<label>` element (a `<span>`): a
   * `<label>` semantically names one control and can't be associated with a
   * group. Pair with `labelID` + `aria-labelledby` on the group.
   * @default false
   */
  isGroupLabel?: boolean;

  /**
   * ID for the description element (use for aria-describedby on the input).
   */
  descriptionID?: string;

  /**
   * Whether the field is optional. Mutually exclusive with isRequired.
   * @default false
   */
  isOptional?: boolean;

  /**
   * Whether the field is required. Mutually exclusive with isOptional.
   * @default false
   */
  isRequired?: boolean;

  /**
   * Whether the associated input is disabled.
   * @default false
   */
  isDisabled?: boolean;

  /**
   * Icon to display before the label text.
   *
   * 官方类型 `ReactNode | IconType`；Vue 版接受语义名字符串、组件或 VNode。
   */
  labelIcon?: string | Component | VNode;

  /**
   * Status indicator for the field.
   * When set with a message, displays a colored message box below the input.
   */
  status?: FieldStatusInput;

  /**
   * Help text for an info button after the label, named "About {label}".
   */
  labelTooltip?: string;

  /**
   * How the status message is rendered relative to the input.
   * - 'attached': Status sits directly below the input (default, for bordered inputs)
   * - 'detached': Status is a separate element below the field (for checkboxes, switches, sliders)
   * - 'tooltip': No message box; the input surfaces status through a tooltip on its on-field icon
   * @default 'attached'
   */
  statusVariant?: FieldStatusPlacement;

  /**
   * Width of the field. Numbers are treated as pixels, strings are used as-is
   * (e.g. `'100%'`). Sizes the whole field — label, control, and status.
   */
  width?: SizeValue;

  /**
   * Field 盒自定义样式。官方 `xstyle`；Vue 版接受普通 CSS 属性对象或数组，
   * 合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;

  /**
   * Field 根元素的附加 class（官方 `BaseProps<HTMLDivElement>` 的 `className`）。
   *
   * Vue 必须显式声明：未声明时 `className` 走 attrs 透传，而 Vue 的 DOM prop
   * alias 会把它当 `el.className` 写回（`undefined` → 清空 class）。声明为 prop
   * 后由 Field 自己与 `themeProps('field')` 的稳定类合并（G31）。
   */
  className?: string;
}
