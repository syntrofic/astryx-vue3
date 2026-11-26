// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/FieldStatus/index.ts + FieldStatus.tsx（类型部分）

/**
 * @file FieldStatus.types.ts
 * @output FieldStatusVariantMap / FieldStatusVariant / FieldStatusProps
 * @position FieldStatus 公共类型；`FieldStatusVariantMap` 是可扩展点
 *   （主题包通过 TypeScript module augmentation 增加自定义 variant）。
 */

import type {XStyle} from '../../utils';
import type {InputStatusType} from '../Field/types';

/**
 * Extensible variant map for FieldStatus.
 *
 * Theme packages can add custom variants via TypeScript module augmentation:
 * @example
 * ```
 * declare module '@syntrofic/core/FieldStatus' {
 *   interface FieldStatusVariantMap {
 *     'inline': true;
 *   }
 * }
 * ```
 */
export interface FieldStatusVariantMap {
  attached: true;
  detached: true;
  /**
   * @deprecated FieldStatus has no `tooltip` presentation
   * (`component:FieldStatus` FR7): given it directly, it draws a plain message
   * box with no tooltip. Set `statusVariant="tooltip"` on the field control
   * (TextInput, Selector, and the rest), which shows the message from its
   * on-field status icon. Removed in the next minor release.
   */
  tooltip: true;
}

/**
 * FieldStatus variant type. Extensible via module augmentation of FieldStatusVariantMap.
 */
export type FieldStatusVariant = keyof FieldStatusVariantMap;

/**
 * 官方 `FieldStatusProps` 的 Vue 映射。
 *
 * `id` / `aria-*` / `data-*` / 原生事件属于官方 `BaseProps<HTMLDivElement>`，
 * 在 Vue 里走 attrs 透传到根元素（ADR-5）。
 */
export interface FieldStatusBaseProps {
  className?: string;
  /**
   * The type of status to display.
   */
  type: InputStatusType;

  /**
   * The status message to display.
   */
  message: string;

  /**
   * Visual variant of the status message.
   * - 'attached': Overlaps with input above (used in Field)
   * - 'detached': Floats below with spacing (used in Switch, CheckboxInput)
   * @default 'attached'
   */
  variant?: FieldStatusVariant;

  /**
   * 消息框自定义样式。官方 StyleXStyles；Vue 版接受普通 CSS 属性对象或数组，
   * 合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}

/**
 * 官方 `FieldStatus` 是两个调用签名（重载）：
 * 1. `FieldStatusProps & {variant: 'tooltip'}`（已废弃，画普通消息框）；
 * 2. `FieldStatusProps`。
 * Vue SFC 没有重载，用等价的联合投影保留同一分支结构；
 * 第二分支已含 `tooltip`，与官方语义一致（deprecated 仅为诊断标记）。
 */
export type FieldStatusProps =
  | (FieldStatusBaseProps & {
      /**
       * @deprecated FieldStatus has no `tooltip` presentation
       * (`component:FieldStatus` FR7): it draws a plain message box with no
       * tooltip. Set `statusVariant="tooltip"` on the field control instead,
       * which shows the message from its on-field status icon. Removed in the
       * next minor release.
       */
      variant: 'tooltip';
    })
  | FieldStatusBaseProps;
