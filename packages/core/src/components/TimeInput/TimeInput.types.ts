// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TimeInput/TimeInput.tsx（类型部分）
//           + src/utils/timeParser.ts / src/utils/timeFormat.ts / useTypedTime.ts

/**
 * @file TimeInput.types.ts
 * @input 无（纯类型）
 * @output TimeInputProps / TimeInputSize / TimeInputHourFormat / TimeInputNativePicker /
 *   TimeInputPresentation / TimeInputStatus / TimeInputEntryError
 * @position TimeInput 公共类型面；与官方 index.ts 导出集合一致。
 */

import type {
  FieldInputBaseProps,
  FieldStatusPlacement,
  SizeValue,
  TextInputStatus,
  TextInputStatusType,
  TextInputSize,
} from '../TextInput/TextInput.types';
import type {ISOTimeString} from './TimeInput.timeParser';

export type TimeInputStatus = TextInputStatus;
export type TimeInputStatusType = TextInputStatusType;
export type TimeInputSize = TextInputSize;

/** 官方 `TimeInputHourFormat`。 */
export type TimeInputHourFormat = '12h' | '24h';

/** 官方 `InputPresentation`（utils/inputPresentation.ts）。 */
export type InputPresentation =
  | 'text-input'
  | 'popover'
  | 'bottom-sheet'
  | 'native'
  | 'adaptive-bottom-sheet'
  | 'adaptive-native';

/** 官方 `TimeInputPresentation`。 */
export type TimeInputPresentation = InputPresentation;

/** 官方（已废弃）`TimeInputNativePicker`。 */
export type TimeInputNativePicker = 'touch' | 'always' | 'never';

/** 官方 `EntryErrorBehavior`。 */
export type EntryErrorBehavior = 'complete' | 'blur-or-enter';

/** 官方 `TimeInputEntryError`。 */
export interface TimeInputEntryError {
  kind: 'unreadable' | 'outOfRange';
  text: string;
  value?: ISOTimeString;
}

/** TimeInput props（官方 `TimeInputProps`，Vue 投影 + 受控/非受控扩展）。 */
export interface TimeInputProps extends FieldInputBaseProps {
  /** 当前时间（ISO HH:MM 或 HH:MM:SS）。提供即受控。 */
  value?: ISOTimeString;
  /** 非受控初始值。 */
  defaultValue?: ISOTimeString;
  /** Label text（可访问名必需）。 */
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
  /** 禁用原因 tooltip 文本。 */
  disabledMessage?: string;
  /** 值变化回调（清除时收到 undefined）。 */
  onChange?: (value: ISOTimeString | undefined) => void;
  /** 值变化后的异步动作。 */
  changeAction?: (value: ISOTimeString | undefined) => void | Promise<void>;
  /** Loading 状态。@default false */
  isLoading?: boolean;
  /** 最小值（ISO）。 */
  min?: ISOTimeString;
  /** 最大值（ISO）。 */
  max?: ISOTimeString;
  /** 是否包含秒。@default false */
  hasSeconds?: boolean;
  /** 有值时显示清除按钮。@default false */
  hasClear?: boolean;
  /** 挂载后自动聚焦。@default false */
  hasAutoFocus?: boolean;
  /** 小时制（未设置时跟随 locale：en → 12h）。 */
  hourFormat?: TimeInputHourFormat;
  /** 方向键步进分钟数（整数分钟；小数不步进）。@default 1 */
  increment?: number;
  /** 已废弃：时间选择表面策略。 */
  nativePicker?: TimeInputNativePicker;
  /** 时间选择表面策略。@default 'adaptive-native' */
  presentation?: TimeInputPresentation;
  /** Placeholder；未设置时 "Select a time"。 */
  placeholder?: string;
  /** 尺寸。@default 'md' */
  size?: TimeInputSize;
  /** 输入状态。 */
  status?: TimeInputStatus;
  /** 条目错误回调。 */
  onEntryErrorChange?: (error: TimeInputEntryError | null) => void;
  /** 条目错误行为。@default 'complete' */
  entryErrorBehavior?: EntryErrorBehavior;
  /** 状态消息呈现位置。@default 'attached' */
  statusVariant?: FieldStatusPlacement;
  /** 字段宽度：数字按 px，字符串原样。 */
  width?: SizeValue;
  /** label 末尾 info 图标 tooltip 文本。 */
  labelTooltip?: string;
}
