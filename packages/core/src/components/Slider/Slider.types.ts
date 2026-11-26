// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Slider/Slider.tsx（1930 行）类型部分

/**
 * @file Slider.types.ts
 * @input 无（纯类型）
 * @output SliderBaseProps / SliderSingleProps / SliderRangeProps / SliderProps
 *   以及 Vue 增补类型 SliderValue / SliderComponentProps / SliderMark /
 *   SliderOrientation / SliderValueDisplay
 * @position Slider 的公开类型面，与官方 index.ts 的导出集合（SliderProps /
 *   SliderBaseProps / SliderSingleProps / SliderRangeProps）对齐。
 *
 * Vue 增补（官方受控-only；Vue 支持非受控以配合 v-model，见 README）：
 * - `defaultValue`：未提供 `value` 时的初始值（非受控模式）；
 * - `SliderComponentProps`：SFC defineProps 使用的扁平联合类型。
 *
 * 官方 `SliderBaseProps extends Omit<FieldInputBaseProps<HTMLDivElement>, 'onChange'>`：
 * 根 `xstyle`/`className`/`style` 被禁止（Field-composed 输入契约），只保留
 * `container*` / `control*` 样式面；`id`、`aria-*`、`data-*`、原生事件走 Vue attrs。
 */

import type {InputStatus} from '../Field';
import type {FieldInputBaseProps} from '../Field';
import type {SizeValue} from '../../utils';

/** 方向（官方 `orientation`）。 */
export type SliderOrientation = 'horizontal' | 'vertical';

/** 当前值的展示方式（官方 `valueDisplay`）。 */
export type SliderValueDisplay = 'tooltip' | 'text' | 'none';

/** 刻度（官方 `marks` 的元素）。 */
export interface SliderMark {
  /** 刻度在数值轴上的位置。 */
  value: number;
  /** 可选标签文本。 */
  label?: string;
}

/**
 * 官方 `SliderBaseProps` 的 Vue 映射。
 *
 * 官方 `BaseProps` 的 `className` / `style` / `aria-*` / `data-*` / 原生事件在
 * Vue 里走 attrs（ADR-5）；`xstyle`/`className`/`style` 按 Field 家族契约被禁止。
 */
export interface SliderBaseProps extends FieldInputBaseProps {
  /** 控件元素 / 单值 thumb 的 id（官方 `BaseProps.id`）。 */
  id?: string;
  /** 滑块标签（始终渲染，保证可访问性）。 */
  label: string;
  /** 是否视觉隐藏标签（仍可被读屏访问）。 @default false */
  isLabelHidden?: boolean;
  /** 标签下方的描述文本。 */
  description?: string;
  /** 是否禁用。 @default false */
  isDisabled?: boolean;
  /**
   * 禁用原因。与 `isDisabled` 同时提供时，hover / 键盘焦点显示承载该文本的
   * tooltip，thumb 保持可聚焦（`aria-disabled`），值变更仍被阻止。
   */
  disabledMessage?: string;
  /** 是否可选。 @default false */
  isOptional?: boolean;
  /** 是否必填。 @default false */
  isRequired?: boolean;
  /** 状态指示（warning / error / success）。 */
  status?: InputStatus;
  /**
   * 字段宽度。数字按 px、字符串原样（如 `'100%'`）。作用于整个字段
   * （label / control / status），与通过 `xstyle` 设宽不同。
   */
  width?: SizeValue;
  /** 标签尾部 info 图标的提示文本。 */
  labelTooltip?: string;
  /** 最小值。 @default 0 */
  min?: number;
  /** 最大值。 @default 100 */
  max?: number;
  /** 步长。 @default 1 */
  step?: number;
  /** 方向。 @default 'horizontal' */
  orientation?: SliderOrientation;
  /** 自定义值格式化函数（用于展示与 `aria-valuetext`）。 */
  formatValue?: (value: number) => string;
  /** 当前值的展示方式。 @default 'tooltip' */
  valueDisplay?: SliderValueDisplay;
  /** 指定位置上的刻度，可带标签。 */
  marks?: SliderMark[];
  /**
   * 表单提交用的 HTML name。提供时渲染隐藏 input 承载当前值
   * （范围模式两个，对应成对的原生 range input 提交方式）。
   */
  htmlName?: string;
  /** Test ID on the single thumb or the range group. */
  'data-testid'?: string;
}

/** 单值模式（官方 `SliderSingleProps`）。 */
export interface SliderSingleProps extends SliderBaseProps {
  /** 当前值（单 thumb 模式）。 */
  value: number;
  /** 值变更回调（拖动/键盘过程中）。 */
  onChange?: (value: number) => void;
  /** 交互结束回调（抬起或键盘操作后）。 */
  onChangeEnd?: (value: number) => void;
}

/** 范围模式（官方 `SliderRangeProps`）。 */
export interface SliderRangeProps extends SliderBaseProps {
  /** 当前值（范围模式：[min, max]）。 */
  value: [number, number];
  /** 两个 thumb 之间的最小步数。 */
  minStepsBetweenThumbs?: number;
  /** 值变更回调（拖动/键盘过程中）。 */
  onChange?: (value: [number, number]) => void;
  /** 交互结束回调（抬起或键盘操作后）。 */
  onChangeEnd?: (value: [number, number]) => void;
}

/** 官方 `SliderProps = SliderSingleProps | SliderRangeProps`。 */
export type SliderProps = SliderSingleProps | SliderRangeProps;

/** 单值或范围值。 */
export type SliderValue = number | [number, number];

/**
 * SFC `defineProps` 使用的类型：保留官方联合的双分支（单值/范围的
 * `value` 与回调签名分开），`value` 放宽为可选并增补 `defaultValue`，
 * 以便 `v-model:value` 与非受控模式共用。`onChange` / `onChangeEnd`
 * 回调 prop 与 `@change` / `@change-end` 事件等价（组件两者都调）。
 */
export type SliderComponentProps =
  | (Omit<SliderSingleProps, 'value'> & {
      /** 当前值（单 thumb 模式）；可选以支持非受控。 */
      value?: number;
      /** Initial value when using the Vue component without a controlled value. */
      defaultValue?: number;
    })
  | (Omit<SliderRangeProps, 'value'> & {
      /** 当前值（范围模式：[min, max]）；可选以支持非受控。 */
      value?: [number, number];
      /** Initial value when using the Vue component without a controlled value. */
      defaultValue?: [number, number];
    });
