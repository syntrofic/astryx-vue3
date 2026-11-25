// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DateTimeInput/index.ts

/**
 * @file index.ts
 * @input DateTimeInput 组件与类型
 * @output 与官方 index.ts 对齐的导出集合
 * @position 组件入口；由 packages/core/src/index.ts 重新导出（Lead 统一生成）。
 */

export {default as DateTimeInput} from './DateTimeInput.vue';
export type {
  DateTimeInputProps,
  DateTimeInputSize,
  DateTimeInputHourFormat,
  DateTimeInputNativePicker,
  DateTimeInputPresentation,
  DateTimeInputTimeIncrement,
  DateTimeInputTimeOptionInterval,
  DateTimeInputStatus,
  DateTimeInputStatusType,
  DateInputEntryError,
  EntryErrorBehavior,
  ISODateTimeString,
} from './DateTimeInput.types';
