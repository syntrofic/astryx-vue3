// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DateInput/DateInput.tsx（类型部分）
//           + src/utils/inputPresentation.ts + src/utils/dateTypes.ts

/**
 * @file DateInput.types.ts
 * @input 无（纯类型）
 * @output DateInputProps / DateInputSize / DateInputFormat / DateInputStatus /
 *   DateInputStatusType / DateInputEntryError / EntryErrorBehavior /
 *   DateInputNativePicker / DateInputPresentation / ISODateString /
 *   DayOfWeek / DayOfWeekName / CalendarSystem / PickerPresentation
 * @position DateInput 公共类型面；与官方 index.ts 导出集合一致（Vue 增补
 *   `defaultValue` 用于非受控用法，见 docs/02 §4 与 README）。
 */

import type {CSSProperties} from 'vue';
import type {SizeValue, XStyle} from '../../utils';
import type {FieldStatusPlacement, InputStatus, InputSize} from '../Field';

/** ISO 8601 date string in YYYY-MM-DD format. */
export type ISODateString = `${number}${number}${number}${number}-${number}${number}-${number}${number}`;

/** Day of week: 0 = Sunday through 6 = Saturday */
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Three-letter lowercase weekday name, 'sun' through 'sat'. */
export type DayOfWeekName =
  | 'sun'
  | 'mon'
  | 'tue'
  | 'wed'
  | 'thu'
  | 'fri'
  | 'sat';

/** Calendar systems supported by the shared date parser and picker. */
export type CalendarSystem =
  | 'gregory'
  | 'iso8601'
  | 'buddhist'
  | 'roc'
  | 'japanese'
  | 'persian'
  | 'indian'
  | 'hebrew'
  | 'chinese'
  | 'dangi'
  | 'coptic'
  | 'ethiopic'
  | 'ethioaa'
  | 'islamic-civil'
  | 'islamic-tbla'
  | 'islamic-umalqura';

/** 官方 `PickerPresentation`（`InputPresentation` 去掉 `text-input`）。 */
export type PickerPresentation =
  | 'popover'
  | 'bottom-sheet'
  | 'native'
  | 'adaptive-bottom-sheet'
  | 'adaptive-native';

/** 官方 `DateInputPresentation`。 */
export type DateInputPresentation = PickerPresentation;

/** 官方（已废弃）`DateInputNativePicker`。 */
export type DateInputNativePicker = 'touch' | 'always' | 'never';

/** 官方 `EntryErrorBehavior`（FormLayoutContext）。 */
export type EntryErrorBehavior = 'complete' | 'blur-or-enter';

/** 官方 `DateInputSize`。 */
export type DateInputSize = InputSize;

/** 官方 `DateInputFormat`（Timestamp `format` 的 date 成员）。 */
export type DateInputFormat = 'date' | 'date_long' | 'date_weekday' | 'system_date';

export type DateInputStatus = InputStatus;
export type {InputStatusType as DateInputStatusType} from '../Field';

/**
 * 官方 `DateInputEntryError`：字段拒绝输入日期的原因（`onEntryErrorChange` 载荷）。
 */
export interface DateInputEntryError {
  kind:
    | 'unreadable'
    | 'incomplete'
    | 'nonexistent'
    | 'outOfRange'
    | 'unavailable';
  /** The typed text. */
  text: string;
  /** 文本所指的公历 ISO 日期（`outOfRange` / `unavailable` 时提供）。 */
  date?: ISODateString;
}

/** Field 组合输入的样式 props（无根 xstyle/className/style）。 */
export interface DateInputBaseProps {
  containerXstyle?: XStyle;
  containerClassName?: string;
  containerStyle?: CSSProperties;
  controlXstyle?: XStyle;
  controlClassName?: string;
  controlStyle?: CSSProperties;
}

/** DateInput props（官方 `DateInputProps` + Vue 的受控/非受控扩展）。 */
export interface DateInputProps extends DateInputBaseProps {
  /** Label text for the input (required for accessibility). */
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
  /** When disabled, describes the field and shows the reason on hover and keyboard focus. */
  disabledMessage?: string;

  /**
   * 选中的日期（ISO `YYYY-MM-DD`）。**提供即受控**（docs/02 §4）；
   * 未提供时使用内部状态/intialValue（Vue 增补）。
   */
  value?: ISODateString | undefined;
  /** 非受控初始值（Vue 增补；官方无此 prop）。 */
  defaultValue?: ISODateString;
  /** 值变化回调（清除时收到 undefined）。 */
  onChange?: (value: ISODateString | undefined) => void;
  /** 值变化后的异步动作。 */
  changeAction?: (value: ISODateString | undefined) => void | Promise<void>;
  /** Loading 状态。@default false */
  isLoading?: boolean;
  /** 最小可选日期（ISO）。 */
  min?: ISODateString;
  /** 最大可选日期（ISO）。 */
  max?: ISODateString;
  /** 自定义日期约束；任一返回 false 的日期不可选。 */
  dateConstraints?: ReadonlyArray<(date: Date) => boolean>;
  /** Placeholder；未设置时 "Select a date"。 */
  placeholder?: string;
  /** 输入尺寸。@default 'md' */
  size?: DateInputSize;
  /** 输入状态。 */
  status?: DateInputStatus;
  /** 输入日期被字段拒绝时通知（null = 拒绝结束）。 */
  onEntryErrorChange?: (error: DateInputEntryError | null) => void;
  /** 条目错误显示时机。@default 'complete' */
  entryErrorBehavior?: EntryErrorBehavior;
  /** 状态消息呈现位置。@default 'attached' */
  statusVariant?: FieldStatusPlacement;
  /** 字段宽度：数字按 px，字符串原样。 */
  width?: SizeValue;
  /** label 末尾 info 图标 tooltip 文本。 */
  labelTooltip?: string;
  /** 有值时显示清除按钮。@default false */
  hasClear?: boolean;
  /** 日历弹层中同时显示的月份数。@default 1 */
  numberOfMonths?: 1 | 2;
  /** 每周起始日：数字或三字母星期名。@default 0 */
  weekStartsOn?: DayOfWeek | DayOfWeekName;
  /** 已提交日期的显示格式（或自定义函数）。@default 'date_long' */
  format?: DateInputFormat | ((value: ISODateString) => string);
  /** Calendar for typing and the picker. Defaults to the provider calendar, then Gregorian. */
  calendar?: CalendarSystem;
  /** 已废弃：选择表面策略；`presentation` 优先。 */
  nativePicker?: DateInputNativePicker;
  /**
   * 选择表面策略：`popover`（typed 文本 + 日历弹层）/ `native`（OS
   * `<input type="date">`）/ `bottom-sheet`（触摸底部弹层），以及两个
   * adaptive-*（按指针选择）。`presentation` 优先于废弃的 `nativePicker`。
   * @default 'adaptive-native'
   */
  presentation?: DateInputPresentation;
}
