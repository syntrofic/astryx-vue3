// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.23 src/DateRangeInput/DateRangeInput.tsx（类型）

/**
 * @file DateRangeInput.types.ts
 * @input 无
 * @output DateRangeInputProps 及官方导出的全部类型（DateRange / DateRangePreset /
 *   DateRangeInputPresentation / DateRangeInputSize / DateRangeInputStatus / DateRangeInputStatusType）
 * @position DateRangeInput 类型唯一来源；与官方 .d.ts 逐条对齐。
 *
 * Vue 语义差异（ADR-5，见 README）：
 * - 官方 `value`/`onChange` 是**完全受控**（没有 defaultValue）。Vue 版保留 `value`
 *   与 `update:value`，并额外接受 `defaultValue` 支持非受控（docs/02 §4）；
 *   `value` 缺省（undefined）即非受控。
 * - `onChange` 与 Vue `change` 事件共用同一派发入口。
 */

import type {SizeValue} from '../../utils';
import type {ISODateString} from '../DateInput';
import type {CalendarSystem, DayOfWeek, DayOfWeekName} from '../Calendar';
import type {
  AutoCapitalize,
  EnterKeyHint,
  FieldInputBaseProps,
  FieldStatusPlacement,
  InputMode,
  InputStatus,
  InputStatusType,
} from '../Field';
import type {DateRange} from './DateRangeInput.dateUtils';

export type {DateRange};

/** 预设区间（官方 `DateRangePreset`）。 */
export interface DateRangePreset {
  /** 按钮文案。 */
  label: string;
  /** 生成区间；每次选择时调用（官方每次渲染也会调用以判断是否 active/disabled）。 */
  getRange: () => DateRange;
}

/** 触发器尺寸（官方 `DateRangeInputSize`）。 */
export type DateRangeInputSize = 'sm' | 'md' | 'lg';

/** Adaptive mode follows the primary pointer, independently of viewport width. */
export type DateRangeInputPresentation = 'popover' | 'bottom-sheet' | 'adaptive-bottom-sheet';

/** 官方 `DateRangeInputStatus` = Field 的 `InputStatus`。 */
export type DateRangeInputStatus = InputStatus;
/** 官方 `DateRangeInputStatusType` = Field 的 `InputStatusType`。 */
export type DateRangeInputStatusType = InputStatusType;

/** 日期范围输入 props（官方 DateRangeInputProps + Vue 非受控增补）。 */
export interface DateRangeInputProps extends FieldInputBaseProps {
  /**
   * Label text for the input (required for accessibility).
   */
  label: string;

  /**
   * Whether to visually hide the label (still accessible to screen readers).
   * @default false
   */
  isLabelHidden?: boolean;

  /**
   * Description text displayed between the label and input.
   */
  description?: string;

  /**
   * Whether the field is optional. Mutually exclusive with isRequired.
   * @default false
   */
  isOptional?: boolean;

  /**
   * Whether the field is required. Mutually exclusive with isRequired.
   * @default false
   */
  isRequired?: boolean;

  /**
   * Whether the input is disabled.
   * @default false
   */
  isDisabled?: boolean;

  /**
   * Explains why the input is disabled. When set together with `isDisabled`,
   * the input is described by this text, also shown in a
   * tooltip on hover or keyboard focus.
   */
  disabledMessage?: string;

  /**
   * The selected date range, or null if no range is selected.
   * 提供即受控（官方语义）；缺省时使用 `defaultValue` 的非受控模式。
   */
  value?: DateRange | null;

  /**
   * 非受控初始区间（Vue 增补；官方只有受控 `value`）。
   * @default null
   */
  defaultValue?: DateRange | null;

  /** Called when a range is committed or cleared. */
  onChange?: (value: DateRange | null) => void;

  /** Called on activation of the enabled primary range trigger. */
  onClick?: (event: MouseEvent & {readonly currentTarget: HTMLButtonElement}) => void;

  /**
   * Async action on change. Fires after the emitted `change`.
   */
  changeAction?: (value: DateRange | null) => void | Promise<void>;

  /**
   * Whether the input is in a loading state.
   * @default false
   */
  isLoading?: boolean;

  /**
   * Minimum selectable date in ISO format.
   */
  min?: ISODateString;

  /**
   * Maximum selectable date in ISO format.
   */
  max?: ISODateString;

  /**
   * Custom date constraint functions. A date is disabled if ANY returns false.
   */
  dateConstraints?: ReadonlyArray<(date: Date) => boolean>;

  /**
   * Maximum number of days the selected range may span, counting both endpoints.
   */
  maxRangeSpan?: number;

  /**
   * Minimum number of days the selected range must span, counting both endpoints.
   * @default 1
   */
  minRangeSpan?: number;

  /**
   * Preset date ranges shown as quick-select options beside the calendar.
   */
  presets?: ReadonlyArray<DateRangePreset>;

  /**
   * Whether to show a clear button when a range is selected.
   * @default true
   */
  hasClear?: boolean;

  /**
   * Placeholder text shown when no range is selected.
   * @default 'Select date range'
   */
  placeholder?: string;

  /**
   * The size of the trigger.
   * @default 'md'
   */
  size?: DateRangeInputSize;

  /**
   * Status indicator for the input.
   */
  status?: InputStatus;

  /**
   * How the status message is placed relative to the input.
   * @default 'attached'
   */
  statusVariant?: FieldStatusPlacement;

  /**
   * Width of the field. Numbers are pixels, strings are used as-is.
   */
  width?: SizeValue;

  /**
   * Tooltip text to display in an info icon at the end of the label.
   */
  labelTooltip?: string;

  /**
   * Number of months to display in the calendar.
   * @default 2
   */
  numberOfMonths?: 1 | 2;

  /** Defaults to adaptive-bottom-sheet. A coarse primary pointer opens the sheet. */
  presentation?: DateRangeInputPresentation;

  /**
   * The calendar the trigger text and the popover calendar show.
   * Defaults to the provider calendar, with Gregorian as the fallback.
   */
  calendar?: CalendarSystem;

  /**
   * First day of week in the calendar.
   * @default 0
   */
  weekStartsOn?: DayOfWeek | DayOfWeekName;

  /** Native attributes forwarded to the primary range trigger. */
  autoCapitalize?: AutoCapitalize;
  enterKeyHint?: EnterKeyHint;
  inputMode?: InputMode;
}
