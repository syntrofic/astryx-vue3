// Copyright (c) Meta Platforms, Inc. and affiliates.
export {NAMESPACE, classPrefix, dataAttrNamespace, cssVarNamespace, stableClassName, dataAttr, cssVar} from './naming';
export {
  themeProps,
  themeDataAttributes,
  themeDataAttributeName,
  pickDataAttributes,
  type ClassValue,
  type ClassProps,
  type ThemeDataAttributes,
  type ThemeProps,
} from './themeProps';
export {cx, toStyle, mergeProps, type ClassInput, type XStyle} from './mergeProps';
export type {SizeValue, Elevation, SpacingStep, Status} from './types';

// ---- 日期 / 时间 / 字符 / ARIA 共享实现（官方 utils/*.ts 逐行移植）----
// 这些符号此前只存在于组件私有副本或 i18n 内部文件；现已按官方同名同形落到
// utils/ 共享目录并公开导出。组件侧的临时副本（Calendar/DateInput/… 与
// TimeInput.timeParser.ts、i18n/plainDate.ts、i18n/characters.ts）待后续批次
// 切换为从本 barrel 导入后删除。
export {
  plainDateCreate,
  plainDateFromISO,
  plainDateToISO,
  plainDateToDate,
  plainDateFromDate,
  plainDateToday,
  getDaysInMonth,
  plainDateDayOfWeek,
  plainDateAddMonths,
  plainDateAddDays,
  plainDateToInstant,
  plainDateFromInstant,
  plainDateIsBefore,
  plainDateIsAfter,
  plainDateIsEqual,
  plainDateMax,
  plainDateMin,
  plainDateIsInRange,
  plainDateSetFirstOfMonth,
  plainDateSetStartOfWeek,
  plainDateSetEndOfWeekExclusive,
  plainDateGetWeekNumber,
  plainDateFormat,
  formatSharedDate,
  DATE_FORMAT_WITH_WEEKDAY,
  DATE_FORMAT_SHORT_WITH_WEEKDAY,
  DATE_FORMAT_LONG,
  DATE_FORMAT_MONTH_YEAR,
  DATE_FORMAT_MONTH_ONLY,
  DATE_FORMAT_WEEKDAY_ONLY,
  DATE_FORMAT_SHORT,
  DATE_FORMAT_SHORT_WITH_YEAR,
  SHARED_DATE_FORMAT_OPTIONS,
  type SharedDateFormat,
  // 官方同模块但不在 utils/index.d.ts 公开面的日期格式化原语（i18n 内部共用）
  dateTimeFormatAtCall,
  dateTimeFormatFor,
  getTimeZoneParts,
  getWallClock,
  nearestAcceptedDate,
  plainDateDiffDays,
  plainDateFormatDayNumber,
  plainDateFormatStandaloneMonthYear,
  plainDateFormatToParts,
  plainDateWeekFieldName,
  plainDateWeekdayNames,
  type NearestAcceptedDateOptions,
  type WallClock,
} from './plainDate';
export {
  parseISOTime,
  formatISOTime,
  formatDisplayTime12h,
  formatDisplayTime24h,
  parseTimeInput,
  compareTime,
  isTimeInRange,
  clampTime,
  adjustTime,
  createISOTimeString,
  type ISOTimeString,
  type ParsedTime,
} from './timeParser';
export {parseDateInput, dateToISO, parseISO, isLocaleDayFirst} from './dateParser';
export {characterCount, firstCharacter, truncateCharacters} from './characters';
export {getInputARIA, type InputARIA, type InputARIAInputGroup} from './inputAria';

export type {ISODateString, DayOfWeek, PlainDate, DateRange} from '../i18n/dateTypes';
export {parseStyleKey} from '../theme/generateThemeRules';
export {getKey, type Key, type KeyFallback} from '../composables/getKey';
export {mergeRefs} from '../composables/useMergedRefs';
export {composeEventHandlers} from '../composables/composeEventHandlers';
export {isFocusDetached} from './isFocusDetached';
export {groupItems, getItemGroup, type ItemGroup, type GroupItemsOptions} from './groupItems';
export {observeResize, unobserveResize} from './sharedResizeObserver';
export {isRenderable} from './isRenderable';
export {parseHex, parseRgb, parseColor, formatHex, formatColor, toGLFloats, type RGBA} from './color';
export {devWarn, devError, warnOnce, formatDevMessage} from '../composables/devWarning';
export {isImeKeyEvent} from '../composables/platform';
export {rtlStyles} from './rtlStyles';
export {focusOutlineStyles, focusOutlineProps} from './focusOutline';
export {interactionOverlayStyles} from './interactionOverlay';
