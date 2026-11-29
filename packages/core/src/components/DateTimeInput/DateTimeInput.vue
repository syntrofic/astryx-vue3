<template>
  <DateTimeInputPointerField
    v-if="surface === 'desktop' || usesTypedTimeWithNativeDate"
    ref="surfaceField"
    v-bind="(surfaceBindings() as any)"
    :entryErrorBehavior="props.entryErrorBehavior"
    :uses-native-date="usesTypedTimeWithNativeDate"
    :onEntryErrorChange="props.onEntryErrorChange ? forwardEntryError : undefined" />
  <DateTimeInputNativeField
    v-else-if="surface === 'native'"
    ref="surfaceField"
    v-bind="(surfaceBindings() as any)"
    :entryErrorBehavior="props.entryErrorBehavior"
    :onEntryErrorChange="props.onEntryErrorChange" />
  <TouchDateTimeField
    v-else
    ref="surfaceField"
    :key="resolvedCalendar"
    v-bind="(surfaceBindings() as any)" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DateTimeInput/DateTimeInput.tsx（2235 行，表面切换）
// + useCalendarPresentation.ts + utils/inputPresentation.ts

/**
 * @file DateTimeInput.vue
 * @input props（官方 DateTimeInputProps 全集）+ attrs（base props 落在日期输入上）
 * @output 按 `presentation` / 废弃的 `nativePicker` / 指针类型选择三个表面：
 *   - `desktop`：typed 桌面表面（popover 日历 + 预设时间列表）→ PointerDateTimeField
 *   - `native`：OS 日期和时间控件，或保留带秒数、指定步长或预设选项的时间文本段
 *   - `sheet`：底部弹层触摸表面（日期日历 + 时间轮盘/预设）→ TouchDateTimeField
 * @position DateTimeInput 的公共入口与表面切换器（官方同名组件）。
 *
 * 官方语义（逐行对应）：
 * - `presentation` 优先于废弃的 `nativePicker`；
 * - 默认 `adaptive-native`：细指针 → desktop typed，粗指针 → native；
 * - 非 Gregorian 历法下 native/adaptive-native 退回 Astryx 自己的表面；
 * - `useMediaQuery` 在 SSR 返回 false → 服务端始终渲染 desktop typed 表面。
 *
 * 官方 `nativeMode` 的三种来源：
 * - `legacy`：`presentation` 未设置且 `nativePicker="always"`；
 * - `forced`：`presentation="native"`；
 * - `adaptive`：粗指针下的 `adaptive-native`。
 */

import {useSize} from '../SizeContext';
import {computed, useAttrs, useTemplateRef, watch} from 'vue';
import {
  TOUCH_QUERY,
  useDevWarning,
  useMediaQuery,
  warnOnce,
} from '../../composables';
import DateTimeInputPointerField from './DateTimeInputPointerField.vue';
import DateTimeInputNativeField from './DateTimeInputNativeField.vue';
import TouchDateTimeField from './TouchDateTimeField.vue';
import {
  calendarPickerPresentation,
  effectivePickerPresentation,
  resolvePickerPresentation,
} from './DateTimeInput.surface';
import {useCalendarSystem, resolveShownCalendar} from '../../i18n/useCalendarSystem';
import {
  isGregorianCalendar,
  type CalendarSystem,
} from '../../i18n/calendarSystem';
import {provideDateTimeInputValue} from './useDateTimeInputValue';
import type {DateInputEntryError, DateTimeInputProps, ISODateTimeString} from './DateTimeInput.types';

defineOptions({name: 'AstryxDateTimeInput', inheritAttrs: false});

const props = withDefaults(defineProps<DateTimeInputProps>(), {
  isLabelHidden: false,
  isOptional: false,
  isRequired: false,
  isDisabled: false,
  value: undefined,
  defaultValue: undefined,
  isLoading: false,
  hasSeconds: false,
  hourFormat: undefined,
  timeIncrement: 1,
  timeOptionInterval: undefined,
  hasClear: false,
  placeholder: undefined,
  calendar: undefined,
  timePlaceholder: undefined,
  timeLabel: undefined,
  numberOfMonths: 1,
  weekStartsOn: 0,
  nativePicker: undefined,
  presentation: undefined,
});

const size = useSize(() => props.size, 'md');

const emit = defineEmits<{
  'update:value': [value: ISODateTimeString | undefined];
  change: [value: ISODateTimeString | undefined];
  entryErrorChange: [error: DateInputEntryError | null];
}>();
const forwardEntryError = (error: DateInputEntryError | null) =>
  emit('entryErrorChange', error);

provideDateTimeInputValue(props, value => {
  emit('update:value', value);
  emit('change', value);
});

const attrs = useAttrs();
const isTouch = useMediaQuery(TOUCH_QUERY, false);

useDevWarning(
  'DateTimeInput',
  '`nativePicker` is deprecated; use `presentation` instead (`touch` → `adaptive-native`, `always` → `native`, `never` → `adaptive-bottom-sheet`). `presentation` wins when both are set.',
  () => props.nativePicker !== undefined,
);
const providerCalendar = useCalendarSystem(undefined, 'DateTimeInput');
const resolvedCalendar = computed(() =>
  resolveShownCalendar(
    (props.calendar as CalendarSystem | undefined) ??
      providerCalendar.value ??
      'gregory',
    'DateTimeInput',
  ),
);

const presentation = computed(() =>
  calendarPickerPresentation(
    effectivePickerPresentation(props.presentation, props.nativePicker),
    isGregorianCalendar(resolvedCalendar.value),
  ),
);

/** 官方 useCalendarPresentation：显式 native 被非 Gregorian 否决时开发期 warnOnce。 */
const isNativeOverridden = computed(
  () =>
    props.presentation === 'native' &&
    !isGregorianCalendar(resolvedCalendar.value),
);
watch(
  [isNativeOverridden, resolvedCalendar],
  ([overridden, currentCalendar]) => {
    if (!overridden) return;
    warnOnce(
      `presentation-native-calendar:DateTimeInput:${currentCalendar}`,
      'DateTimeInput',
      `presentation="native" shows the Astryx picker in the "${currentCalendar}" ` +
        'calendar, because the native date control shows only Gregorian ' +
        'dates: the popover on a fine pointer and the bottom sheet on a ' +
        'coarse pointer.',
    );
  },
  {immediate: true, flush: 'post'},
);

const surface = computed(() =>
  resolvePickerPresentation(presentation.value, isTouch.value),
);

/** 官方 `nativeMode`：区分显式 native / legacy always / 粗指针自适应。 */
const nativeModeForSurface = computed<'legacy' | 'forced' | 'adaptive'>(() => {
  if (presentation.value === 'native') return props.presentation === undefined && props.nativePicker === 'always'
    ? 'legacy' : 'forced';
  return 'adaptive';
});
const usesTypedTimeWithNativeDate = computed(() => surface.value === 'native' &&
  nativeModeForSurface.value !== 'forced' &&
  (props.hasSeconds || props.timeIncrement !== 1 || props.timeOptionInterval !== undefined));

function surfaceBindings(): Record<string, unknown> {
  const out: Record<string, unknown> = {
    ...props,
    ...(attrs as Record<string, unknown>),
  };
  delete out.presentation;
  delete out.nativePicker;
  delete out.onChange;
  delete out.onEntryErrorChange;
  // Touch 表面不接收 typed entry-error 配置（官方 sheetProps 解构掉它）；
  // typed/native wrapper 在模板里显式补回，避免经 attrs 落 DOM。
  delete out.entryErrorBehavior;
  // Surfaces receive the RESOLVED calendar (official DateTimeInput.tsx).
  out.calendar = resolvedCalendar.value;
  out.size = size.value;
  return out;
}

const surfaceField = useTemplateRef<{el: HTMLInputElement | null}>('surfaceField');
const el = computed(() => surfaceField.value?.el ?? null);
defineExpose({surface, el, focus: () => el.value?.focus(), blur: () => el.value?.blur()});
</script>
