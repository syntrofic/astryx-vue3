<template>
  <DateInputPointerField
    v-if="surface === 'desktop'"
    ref="surfaceField"
    v-bind="(surfaceBindings() as any)"
    :calendar="calendar"
    :entryErrorBehavior="props.entryErrorBehavior"
    :onEntryErrorChange="props.onEntryErrorChange ? forwardEntryError : undefined" />
  <NativeDateField
    v-else-if="surface === 'native'"
    ref="surfaceField"
    v-bind="(surfaceBindings() as any)"
    :onEntryErrorChange="props.onEntryErrorChange" />
  <TouchDateField
    v-else
    ref="surfaceField"
    :key="calendar"
    v-bind="(surfaceBindings() as any)"
    :calendar="calendar" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DateInput/DateInput.tsx（1251 行，表面切换）
// + useCalendarPresentation.ts + utils/inputPresentation.ts

/**
 * @file DateInput.vue
 * @input props（官方 DateInputProps 全集）+ attrs（base props 落在日期输入上）
 * @output 按 `presentation` / 废弃的 `nativePicker` / 指针类型选择三个表面之一：
 *   - `desktop`：typed pointer 表面（typed 文本 + popover 日历）→ PointerDateField
 *   - `native`：`<input type="date">` 原生表面 → NativeDateField
 *   - `sheet`：底部弹层触摸表面（月滚动 + 年月轮盘）→ TouchDateField
 * @position DateInput 的公共入口与表面切换器（官方同名组件）。
 *
 * 官方语义（逐行对应）：
 * - `presentation` 优先于废弃的 `nativePicker`（`touch`→adaptive-native、
 *   `always`→native、`never`→adaptive-bottom-sheet）；
 * - 默认 `adaptive-native`：细指针 → desktop，粗指针 → native；
 * - 非 Gregorian 历法下 native/adaptive-native 退回 Astryx 自己的表面
 *   （细指针 popover、粗指针 bottom sheet）；
 * - `useMediaQuery` 在 SSR 返回 false，因此服务端始终渲染 pointer surface，
 *   水合后再切换（与官方一致，见 ADR / parity 文档）。
 *
 * `presentation`/`nativePicker`/`calendar` 不传给子表面（官方 switch 里被解构掉）；
 * 其余 props 与 attrs 原样下传。`entryErrorChange` 只在有 typed 文本的表面出现。
 */

import {computed, onMounted, useAttrs, useTemplateRef, watch} from 'vue';
import {
  TOUCH_QUERY,
  useDevWarning,
  useMediaQuery,
  warnOnce,
} from '../../composables';
import {
  resolveShownCalendar,
  useCalendarSystem,
} from '../../i18n/useCalendarSystem';
import {
  isGregorianCalendar,
  type CalendarSystem,
} from '../../i18n/calendarSystem';
import DateInputPointerField from './DateInputPointerField.vue';
import NativeDateField from './NativeDateField.vue';
import TouchDateField from './TouchDateField.vue';
import {ensureDateInputInputFocusStyles} from './DateInput.inputFocusStyles';
import {
  calendarPickerPresentation,
  effectivePickerPresentation,
  resolvePickerPresentation,
} from './DateInput.surface';
import {provideDateInputState} from './useDateInputState';
import type {
  DateInputEntryError,
  DateInputProps,
  ISODateString,
} from './DateInput.types';

// 官方 `inputDisabledFocusStyles.inputFocusRing` 的覆盖方向规则（三个表面共用）：
// 运行时注入，避免写进 SFC <style> 被 parity:css 记为多余属性（理由见该模块注释）。
onMounted(() => {
  if (typeof document !== 'undefined') {
    ensureDateInputInputFocusStyles(document);
  }
});

defineOptions({name: 'AstryxDateInput', inheritAttrs: false});

const props = withDefaults(defineProps<DateInputProps>(), {
  isLabelHidden: false,
  isOptional: false,
  isRequired: false,
  isDisabled: false,
  isLoading: false,
  size: undefined,
  statusVariant: 'attached',
  hasClear: false,
  numberOfMonths: 1,
  weekStartsOn: 0,
  format: 'date_long',
  presentation: undefined,
  defaultValue: undefined,
});

const emit = defineEmits<{
  'update:value': [value: ISODateString | undefined];
  change: [value: ISODateString | undefined];
  entryErrorChange: [error: DateInputEntryError | null];
}>();
const forwardEntryError = (error: DateInputEntryError | null) => emit('entryErrorChange', error);
provideDateInputState(props, value => {
  emit('update:value', value);
  emit('change', value);
});


// 官方 `useMediaQuery(TOUCH_POINTER_QUERY)`：SSR/首帧 false。
const isTouch = useMediaQuery(TOUCH_QUERY, false);

useDevWarning(
  'DateInput',
  '`nativePicker` is deprecated; use `presentation` instead (`touch` → `adaptive-native`, `always` → `native`, `never` → `adaptive-bottom-sheet`). `presentation` wins when both are set.',
  () => props.nativePicker !== undefined,
);
/** 官方 `useCalendarSystem(calendarProp, 'DateInput')`：自身 prop → Provider → gregory。 */
const providerCalendar = useCalendarSystem(undefined, 'DateInput');
const calendar = computed(() =>
  resolveShownCalendar(
    (props.calendar as CalendarSystem | undefined) ??
      providerCalendar.value ??
      'gregory',
    'DateInput',
  ),
);

/** 官方 `useCalendarPresentation` 的返回值（calendar + 被历法修正过的 presentation）。 */
const presentation = computed(() =>
  calendarPickerPresentation(
    effectivePickerPresentation(props.presentation, props.nativePicker),
    isGregorianCalendar(calendar.value),
  ),
);

/** 官方 useCalendarPresentation：显式 native 被非 Gregorian 否决时开发期 warnOnce。 */
const isNativeOverridden = computed(
  () => props.presentation === 'native' && !isGregorianCalendar(calendar.value),
);
watch(
  [isNativeOverridden, calendar],
  ([overridden, currentCalendar]) => {
    if (!overridden) return;
    warnOnce(
      `presentation-native-calendar:DateInput:${currentCalendar}`,
      'DateInput',
      `presentation="native" shows the Astryx picker in the "${currentCalendar}" ` +
        'calendar, because the native date control shows only Gregorian ' +
        'dates: the popover on a fine pointer and the bottom sheet on a ' +
        'coarse pointer.',
    );
  },
  {immediate: true, flush: 'post'},
);

/** 官方 `resolvePickerPresentation(presentation, isTouch)`。 */
const surface = computed(() =>
  resolvePickerPresentation(presentation.value, isTouch.value),
);

const attrs = useAttrs();

/**
 * 下传给表面的 bindings。
 *
 * - 去掉 `presentation` / `nativePicker` / `calendar`：官方 switch 里解构掉，
 *   表面不接收（`calendar` 由 DateInput 解析后传，native 表面也不用）；
 * - 去掉 `onChange` / `onEntryErrorChange`：本组件已把子表面的 emit 转成同名
 *   emit（`change` / `entryErrorChange`），再下传 prop 会重复调用调用方回调；
 * - 入口负责判断受控状态，子表面共享同一提交值与待处理操作。
 */
function surfaceBindings(): Record<string, unknown> {
  const out: Record<string, unknown> = {...props, ...attrs};
  delete out.presentation;
  delete out.nativePicker;
  delete out.calendar;
  delete out.onChange;
  delete out.onEntryErrorChange;
  // 只有 typed pointer 表面接收 entryErrorBehavior；native/sheet 既不用它，
  // 也不能让它经 attrs 落到 DOM（官方 switch 的解构语义）。
  delete out.entryErrorBehavior;
  return out;
}

const surfaceField = useTemplateRef<{el: HTMLInputElement | null}>('surfaceField');
const el = computed(() => surfaceField.value?.el ?? null);
defineExpose({surface, el, focus: () => el.value?.focus(), blur: () => el.value?.blur()});
</script>
