// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/NumberInput/NumberInput.tsx（类型部分）

/**
 * @file NumberInput.types.ts
 * @input 无（纯类型）
 * @output NumberInputProps / NumberInputSize / NumberInputStatus /
 *   NumberInputStatusType / NumberInputEntryError / EntryErrorBehavior
 * @position NumberInput 公共类型面；与官方 index.ts 导出集合一致。
 */

import type {FieldProps} from '../Field';
import type {
  FieldInputBaseProps,
  FieldStatusPlacement,
  SizeValue,
  TextInputStatus,
  TextInputStatusType,
  TextInputSize,
} from '../TextInput/TextInput.types';

export type NumberInputStatus = TextInputStatus;
export type NumberInputStatusType = TextInputStatusType;
export type NumberInputSize = TextInputSize;

/** 官方 `EntryErrorBehavior`（FormLayoutContext 的枚举投影）。 */
export type EntryErrorBehavior = 'complete' | 'blur-or-enter';

/**
 * Why a NumberInput rejects the text that a person typed（官方 `NumberInputEntryError`）。
 */
export interface NumberInputEntryError {
  kind: 'unreadable' | 'fractional' | 'outOfRange';
  text: string;
  value?: number;
}

/** Vue component inputs, including uncontrolled initialization and v-model. */
export interface NumberInputRuntimeProps extends FieldInputBaseProps {
  /** 当前值（number；空值 = null）。提供即受控；`defaultValue` 供非受控。 */
  value?: number | null;
  /** 非受控初始值。@default null */
  defaultValue?: number | null;
  /** Label text for the input (always rendered for accessibility). */
  label: string;
  /** 是否视觉隐藏 label。@default false */
  isLabelHidden?: boolean;
  /** Description text displayed between the label and input. */
  description?: string;
  /** 是否可选。@default false */
  isOptional?: boolean;
  /** 是否必填。@default false */
  isRequired?: boolean;
  /** 是否禁用。@default false */
  isDisabled?: boolean;
  /** 是否只读（不可编辑、不可步进）。@default false */
  isReadOnly?: boolean;
  /** 禁用原因 tooltip 文本。 */
  disabledMessage?: string;
  /** 起始图标。 */
  startIcon?: unknown;
  /** label 前置图标。 */
  labelIcon?: FieldProps['labelIcon'];
  /** 输入状态。 */
  status?: NumberInputStatus;
  /** 条目错误回调（官方 onEntryErrorChange）。 */
  onEntryErrorChange?: (error: NumberInputEntryError | null) => void;
  /** 条目错误行为。 */
  entryErrorBehavior?: EntryErrorBehavior;
  /** 状态消息呈现位置。@default 'attached' */
  statusVariant?: FieldStatusPlacement;
  /** 尺寸。@default 'md' */
  size?: NumberInputSize;
  /** 值变化回调（官方签名；hasClear 时也收到 null）。 */
  onChange?: (value: number | null) => void;
  /** 值变化后的异步动作。 */
  changeAction?: (value: number | null) => void | Promise<void>;
  /** Loading 状态。@default false */
  isLoading?: boolean;
  /** Placeholder 文本。 */
  placeholder?: string;
  /** 字段宽度：数字按 px，字符串原样。 */
  width?: SizeValue;
  /** label 末尾 info 图标 tooltip 文本。 */
  labelTooltip?: string;
  /** 挂载后自动聚焦。@default false */
  hasAutoFocus?: boolean;
  /** 原生 name 属性。 */
  htmlName?: string;
  /** 原生 autocomplete。 */
  autoComplete?: string;
  /** 最小值；更小的输入在 blur/Enter 时 clamp 到该值。 */
  min?: number | null;
  /** 最大值。 */
  max?: number | null;
  /** 步进增量。@default 1 */
  step?: number | null;
  /** 非编辑状态下格式化已提交值（聚焦时显示原始可编辑数字）。 */
  formatValue?: (value: number) => string;
  /** 聚焦时滚轮步进。@default true */
  isWheelEnabled?: boolean;
  /** 在输入尾部显示 +/− 步进按钮（coarse pointer 下隐藏）。@default false */
  hasNumberSteppers?: boolean;
  /** 输入尾部单位文本（如 '%'、'GB'）。 */
  units?: string | null;
  /** 只允许整数。@default false */
  isIntegerOnly?: boolean;
  /** 原生 focus 回调。 */
  onFocus?: (e: FocusEvent) => void;
  /** 原生 blur 回调。 */
  onBlur?: (e: FocusEvent) => void;
  /** Enter 键回调。 */
  onEnter?: () => void;
  /** 原生 keydown 回调。 */
  onKeyDown?: (e: KeyboardEvent) => void;
  /** 有值时显示清除按钮（清除为 null）。@default false */
  hasClear?: boolean;
}

type NumberInputValueProps = Omit<NumberInputRuntimeProps, 'value' | 'hasClear' | 'onChange' | 'changeAction'> & {
  value: number | null | undefined;
};

export type NumberInputProps = NumberInputValueProps & (
  | {hasClear?: false; onChange: (value: number) => void; changeAction?: (value: number) => void | Promise<void>}
  | {hasClear: true; onChange: (value: number | null) => void; changeAction?: (value: number | null) => void | Promise<void>}
);
