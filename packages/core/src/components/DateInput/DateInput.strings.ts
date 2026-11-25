// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 的 i18n 生成英文表（DateInput 家族）。

/**
 * @file DateInput.strings.ts
 * @input 共享 i18n（`useComponentTranslator` + generated-english/DateInput）
 * @output `useDateInputStrings()` —— DateInput 家族文案的翻译门面
 * @position 替代旧的 `DateInput.i18n.ts` 英文表：文案的单一来源是
 *   `i18n/generated-english/DateInput/*`（官方 catalog），随
 *   `InternationalizationProvider` 的 locale 生效；无 Provider 时回退英文。
 */

import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import dateInputEnglish from '../../i18n/generated-english/DateInput/DateInput.generated';
import nativeDateFieldEnglish from '../../i18n/generated-english/DateInput/NativeDateField.generated';
import touchDateFieldEnglish from '../../i18n/generated-english/DateInput/TouchDateField.generated';
import useTypedDateEnglish from '../../i18n/generated-english/DateInput/useTypedDate.generated';
import inputStatusIconEnglish from '../../i18n/generated-english/hooks/useInputStatusIcon.generated';

registerEnglishFallback(dateInputEnglish);
registerEnglishFallback(nativeDateFieldEnglish);
registerEnglishFallback(touchDateFieldEnglish);
registerEnglishFallback(useTypedDateEnglish);
registerEnglishFallback(inputStatusIconEnglish);

/** 触摸表面可用月份/年份与「Done」的 aria 后缀（官方 `chooseMonthYear` 的 `{monthYear}`）。 */
export interface DateInputStrings {
  placeholder: string;
  openCalendar: string;
  closeCalendar: string;
  dialogLabel: string;
  clear: (label: string) => string;
  loading: string;
  invalidDate: string;
  /** 不存在的日期；给了日历时官方 select 走 `yes` 分支。 */
  nonexistentDate: (calendar?: string) => string;
  formatHint: (example: string) => string;
  calendarDescription: (calendar: string) => string;
  outOfRangeBoth: (min: string, max: string) => string;
  outOfRangeMin: (min: string) => string;
  outOfRangeMax: (max: string) => string;
  outOfRangeOther: string;
  chooseMonthYear: (monthYear: string) => string;
  doneChoosingMonth: string;
  monthWheel: string;
  yearWheel: string;
  resetPicking: string;
  savePicking: string;
  previousMonth: string;
  nextMonth: string;
  statusButton: Readonly<Record<'warning' | 'error' | 'success', string>>;
}

/** DateInput 家族文案（在 setup 内调用；随 Provider locale 响应式更新）。 */
export function useDateInputStrings(): DateInputStrings {
  const t = useComponentTranslator();
  return {
    placeholder: t('@astryx.dateInput.placeholder'),
    openCalendar: t('@astryx.dateInput.openCalendar'),
    closeCalendar: t('@astryx.dateInput.closeCalendar'),
    dialogLabel: t('@astryx.dateInput.dialogLabel'),
    clear: (label: string) => t('@astryx.dateInput.clear', {label}),
    loading: t('@astryx.spinner.loading'),
    invalidDate: t('@astryx.dateInput.invalidDate'),
    nonexistentDate: (calendar?: string) =>
      t('@astryx.dateInput.nonexistentDate', {
        named: calendar == null ? 'no' : 'yes',
        calendar,
      }),
    formatHint: (example: string) =>
      t('@astryx.dateInput.formatHint', {example}),
    calendarDescription: (calendar: string) =>
      t('@astryx.dateInput.calendarDescription', {calendar}),
    outOfRangeBoth: (min: string, max: string) =>
      t('@astryx.dateInput.outOfRangeDate', {bounds: 'both', min, max}),
    outOfRangeMin: (min: string) =>
      t('@astryx.dateInput.outOfRangeDate', {bounds: 'min', min}),
    outOfRangeMax: (max: string) =>
      t('@astryx.dateInput.outOfRangeDate', {bounds: 'max', max}),
    outOfRangeOther: t('@astryx.dateInput.outOfRangeDate', {bounds: 'other'}),
    chooseMonthYear: (monthYear: string) =>
      t('@astryx.dateInput.chooseMonthYear', {monthYear}),
    doneChoosingMonth: t('@astryx.dateInput.doneChoosingMonth'),
    monthWheel: t('@astryx.dateInput.monthWheel'),
    yearWheel: t('@astryx.dateInput.yearWheel'),
    resetPicking: t('@astryx.dateInput.resetPicking'),
    savePicking: t('@astryx.dateInput.savePicking'),
    previousMonth: t('@astryx.calendar.previousMonth'),
    nextMonth: t('@astryx.calendar.nextMonth'),
    statusButton: {
      warning: t('@astryx.input.statusButton.warning'),
      error: t('@astryx.input.statusButton.error'),
      success: t('@astryx.input.statusButton.success'),
    },
  };
}
