// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Field/FieldLabel.tsx（类型部分，393 行）

/**
 * @file FieldLabel.types.ts
 * @output FieldLabelProps
 * @position FieldLabel 公共类型，与官方 .d.ts 逐条对齐。
 */

import type {Component, VNode, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

/**
 * 官方 `FieldLabelProps` 的 Vue 映射。
 *
 * 官方 `BaseProps<HTMLLabelElement>` 的 `style` / `id` / `aria-*` /
 * `data-*` / 原生事件在 Vue 里走 attrs 透传到 label 元素（ADR-5）。
 */
export interface FieldLabelProps {
  /** Additional classes on the component element. */
  className?: string;

  /**
   * Label text (always rendered for accessibility).
   */
  label: string;

  /**
   * ID of the input element this label points AT (rendered as `htmlFor` on the
   * label). This is *not* the id of the label element itself — see `labelID`.
   */
  inputID: string;

  /**
   * The `id` applied TO the label element itself (not the element it points at).
   */
  labelID?: string;

  /**
   * When true, the label is rendered as a `<span>` instead of a `<label>`: a
   * `<label>` semantically names one control and can't be associated with a group.
   * @default false
   */
  isGroupLabel?: boolean;

  /**
   * Whether to visually hide the label (and description) while keeping it
   * accessible to screen readers. Takes no layout space.
   * @default false
   */
  isLabelHidden?: boolean;

  /**
   * Whether the associated input is disabled.
   * @default false
   */
  isDisabled?: boolean;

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
   * Icon to display before the label text.
   *
   * 官方类型 `ReactNode | IconType`；Vue 版接受语义名字符串、组件或 VNode。
   */
  labelIcon?: string | Component | VNode;

  /**
   * Help text for an info button after the label, named "About {label}".
   */
  labelTooltip?: string;

  /**
   * Description displayed below the label. Hidden along with the label when
   * isLabelHidden is true.
   */
  description?: VNodeChild;

  /**
   * ID for the description element (for aria-describedby on the input).
   */
  descriptionID?: string;

  /**
   * label 元素自定义样式。官方 `xstyle`；Vue 版接受普通 CSS 属性对象或数组。
   *
   * 注意：官方 `xstyle` 作用在 label 元素上（不是 description 或 group 包裹层）。
   */
  xstyle?: XStyle;
}
