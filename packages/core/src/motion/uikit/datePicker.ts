// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/uikit/datePicker.ts（68 行）

/**
 * @file uikit/datePicker.ts
 * @input 无
 * @output `datePicker`：UIDatePicker 给它的轮子加的规则（月/年轮改日期、
 *   AM/PM 跟随小时、越界回弹到边界、日期夹到月末）
 * @position UIKit 常量表的 date picker 域（motion/uikit）；日期/时间触摸面板读取。
 */

export const datePicker = {
  calendar: {
    monthYearWheels: {
      /** 转动月/年轮会改 picker 的日期（保留日），并触发 `valueChanged`。 */
      changesDate: true,
    },
  },
  wheels: {
    /** 12 小时制下 AM/PM 列跟随小时：11→12 切换上午/下午，12→1 保持。 */
    meridiemFollowsHour: true,
    /** 分钟轮循环，越过接缝仍保留小时（每列只设置自己的部分）。 */
    minuteSeamKeepsHour: true,
    /** 停在 `minimumDate`/`maximumDate` 之外的列会转回边界。 */
    restPastBound: 'turnToBound',
    /** `.date` 轮里月份没有的日夹到月末（1 月 30 日 → 2 月 28 日）。 */
    dayClampsToMonth: true,
  },
} as const;
