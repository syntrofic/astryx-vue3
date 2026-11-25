// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DateTimeInput/DateTimeInput.tsx（类型面，行 136-648）

/**
 * @file DateTimeInput.types.ts
 * @input 无
 * @output DateTimeInputProps 与官方全部导出类型
 *   （DateTimeInputSize / HourFormat / NativePicker / Presentation / TimeIncrement /
 *   TimeOptionInterval / Status / StatusType / DateInputEntryError / EntryErrorBehavior /
 *   ISODateTimeString）
 * @position DateTimeInput 类型唯一来源；与官方 .d.ts 逐条对齐。
 *
 * Vue 语义差异（ADR-5）：`onChange` 走 emit；`value` 提供即受控，额外支持
 * `defaultValue`（Vue 增补，docs/02 §4）。
 */

import type {SizeValue} from '../../utils';
import type {CalendarSystem, DayOfWeek, DayOfWeekName} from '../Calendar';
import type {DateInputEntryError} from '../DateInput';
import type {
  FieldInputBaseProps,
  InputStatus,
  InputStatusType,
} from '../Field';
import type {ISODateTimeString} from './DateTimeInput.dateUtils';

export type {DateInputEntryError, ISODateTimeString};

/** 官方 `DateTimeInputNativePicker`（deprecated）。 */
export type DateTimeInputNativePicker = 'touch' | 'always' | 'never';

/** 官方 `DateTimeInputPresentation`（PickerPresentation）。 */
export type DateTimeInputPresentation =
  | 'popover'
  | 'bottom-sheet'
  | 'native'
  | 'adaptive-bottom-sheet'
  | 'adaptive-native';

/** 官方 `DateTimeInputHourFormat`。 */
export type DateTimeInputHourFormat = '12h' | '24h';

/** 官方 `DateTimeInputSize`。 */
export type DateTimeInputSize = 'sm' | 'md' | 'lg';

/** 官方 `DateTimeInputTimeIncrement`。 */
export type DateTimeInputTimeIncrement = 1 | 5 | 10 | 15 | 30;

/** 官方 `DateTimeInputTimeOptionInterval`。 */
export type DateTimeInputTimeOptionInterval = 5 | 10 | 15 | 30 | 60;

/** 官方 `DateTimeInputStatus` / `StatusType`。 */
export type DateTimeInputStatus = InputStatus;
export type DateTimeInputStatusType = InputStatusType;

/** 官方 `EntryErrorBehavior`（FormLayoutContext）。 */
export type EntryErrorBehavior = 'complete' | 'blur-or-enter';

/** 日期时间输入 props（官方 DateTimeInputProps + Vue 非受控增补）。 */
export interface DateTimeInputProps extends FieldInputBaseProps {
  /** Label text for the input (required for accessibility). */
  label: string;

  /** @default false */
  isLabelHidden?: boolean;

  description?: string;

  /** @default false */
  isOptional?: boolean;

  /** @default false */
  isRequired?: boolean;

  /** @default false */
  isDisabled?: boolean;

  /** 禁用时通过工具提示显示原因，并将它关联到日期和时间控件。 */
  disabledMessage?: string;

  /** 选中的日期时间（ISO 8601）。提供即受控。 */
  value?: ISODateTimeString;

  /** 非受控初始值（Vue 增补；官方完全受控）。 */
  defaultValue?: ISODateTimeString;

  /** Called when a date and time are committed or cleared. */
  onChange?: (value: ISODateTimeString | undefined) => void;

  /** 异步变更动作（onChange 之后触发）。 */
  changeAction?: (value: ISODateTimeString | undefined) => void | Promise<void>;

  /** @default false */
  isLoading?: boolean;

  /** 最小可选日期时间（同时约束日期与时间）。 */
  min?: ISODateTimeString;

  /** 最大可选日期时间。 */
  max?: ISODateTimeString;

  /** 自定义日期约束（任一返回 false 即禁用）。 */
  dateConstraints?: ReadonlyArray<(date: Date) => boolean>;

  /** 是否包含秒。 @default false */
  hasSeconds?: boolean;

  /** 小时制；缺省跟随 locale 的 hour cycle（Vue 版 locale 固定 en → 12h）。 */
  hourFormat?: DateTimeInputHourFormat;

  /** 时间字段方向键步进的分钟步长。 @default 1 */
  timeIncrement?: DateTimeInputTimeIncrement;

  /** 预设时间下拉的分钟间隔（开启后时间字段变为 combobox）。 */
  timeOptionInterval?: DateTimeInputTimeOptionInterval;

  /** 有值时是否显示清除按钮。 @default false */
  hasClear?: boolean;

  /** 日期部分的占位文案。 @default 'Select a date' */
  placeholder?: string;

  /** 字段读取/写入键入日期的日历。 @default 'gregory' */
  calendar?: CalendarSystem;

  /** 时间部分的占位文案。 @default 'Select a time' */
  timePlaceholder?: string;

  /** 时间部分的可访问名；默认 `"{label} time"`。 */
  timeLabel?: string;

  /** @default 'md' */
  size?: DateTimeInputSize;

  status?: InputStatus;

  /** 日期段拒绝键入文本时触发；null 表示拒绝结束。 */
  onEntryErrorChange?: (error: DateInputEntryError | null) => void;

  /** 段内错误显示时机。 @default 'complete' */
  entryErrorBehavior?: EntryErrorBehavior;

  /** Field 整体宽度。 */
  width?: SizeValue;

  /** label 末尾 info 图标 tooltip 文案。 */
  labelTooltip?: string;

  /** 桌面日历弹层的月数。 @default 1 */
  numberOfMonths?: 1 | 2;

  /** 每周第一天（0=周日…6=周六，或 'sun'…'sat'）。 @default 0 */
  weekStartsOn?: DayOfWeek | DayOfWeekName;

  /** 弃用：改用 `presentation`。 */
  nativePicker?: DateTimeInputNativePicker;

  /** 收集日期与时间的表面策略。 @default 'adaptive-native' */
  presentation?: DateTimeInputPresentation;
}
