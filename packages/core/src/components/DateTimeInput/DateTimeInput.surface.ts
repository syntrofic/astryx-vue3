// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/inputPresentation.ts + useCalendarPresentation.ts

/**
 * @file DateTimeInput.surface.ts
 * @input presentation / nativePicker / calendar 是否 Gregorian / 指针类型
 * @output 解析后的选择表面（desktop / sheet / native）
 * @position DateTimeInput.vue 的表面切换纯函数；与官方 inputPresentation.ts
 *   （`effectivePickerPresentation` / `calendarPickerPresentation` /
 *   `resolvePickerPresentation`）逐行对应，便于单测。
 */

import type {
  DateTimeInputNativePicker,
  DateTimeInputPresentation,
} from './DateTimeInput.types';

/** 官方 `PickerPresentation`（DateTimeInput 的 presentation 名称镜像）。 */
type PickerPresentation = DateTimeInputPresentation;

/** 官方 `DEFAULT_INPUT_PRESENTATION`。 */
export const DEFAULT_INPUT_PRESENTATION: DateTimeInputPresentation = 'adaptive-native';

/** 官方 `pickerPresentationFromNativePicker`（DateTimeInput 无 text-input）。 */
export function pickerPresentationFromNativePicker(
  nativePicker: DateTimeInputNativePicker,
): PickerPresentation {
  switch (nativePicker) {
    case 'touch':
      return 'adaptive-native';
    case 'always':
      return 'native';
    case 'never':
      return 'adaptive-bottom-sheet';
  }
}

/** 官方 `effectivePickerPresentation`：`presentation` 优先于废弃的 `nativePicker`。 */
export function effectivePickerPresentation(
  presentation: PickerPresentation | undefined,
  nativePicker: DateTimeInputNativePicker | undefined,
): PickerPresentation {
  if (presentation !== undefined) return presentation;
  if (nativePicker !== undefined) {
    return pickerPresentationFromNativePicker(nativePicker);
  }
  return DEFAULT_INPUT_PRESENTATION;
}

/**
 * 官方 `calendarPickerPresentation`：`<input type="date">` 只会 Gregorian，
 * 非 Gregorian 历法下 native / adaptive-native 退回 Astryx 自己的表面。
 */
export function calendarPickerPresentation(
  presentation: DateTimeInputPresentation,
  isNativeCalendar: boolean,
): PickerPresentation {
  if (
    !isNativeCalendar &&
    (presentation === 'native' || presentation === 'adaptive-native')
  ) {
    return 'adaptive-bottom-sheet';
  }
  return presentation;
}

/** 解析后真正渲染的表面。 */
export type PickerSurface = 'desktop' | 'sheet' | 'native';

/** 官方 `resolvePickerPresentation`。 */
export function resolvePickerPresentation(
  presentation: DateTimeInputPresentation,
  isCoarsePointer: boolean,
): PickerSurface {
  switch (presentation) {
    case 'popover':
      return 'desktop';
    case 'bottom-sheet':
      return 'sheet';
    case 'native':
      return 'native';
    case 'adaptive-bottom-sheet':
      return isCoarsePointer ? 'sheet' : 'desktop';
    case 'adaptive-native':
      return isCoarsePointer ? 'native' : 'desktop';
  }
}

/** `calendar` prop → 是否 Gregorian（Vue 版只实现 gregory/iso8601）。 */
export function isGregorianCalendarValue(
  calendar: string | undefined,
): boolean {
  return calendar == null || calendar === 'gregory' || calendar === 'iso8601';
}
