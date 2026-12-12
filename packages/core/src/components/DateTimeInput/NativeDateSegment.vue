<template>
  <button
    type="button"
    :aria-disabled="isEffectivelyDisabled || undefined"
    :aria-label="openCalendarLabel"
    tabindex="-1"
    :class="iconButtonClass"
    @click="openPicker">
    <Icon
      icon="calendar"
      size="sm"
      color="secondary"
      v-bind="toggleIconTheme" />
  </button>
  <span class="astryx-date-time-input__native-slot">
    <input
      ref="inputEl"
      v-bind="inputProps"
      :dir="(inputProps.dir as string | undefined) ?? getLocaleDirection(locale)"
      class="astryx-text__page-align"
      :id="id"
      type="date"
      :min="min"
      :max="max"
      :disabled="isEffectivelyDisabled && !isFocusableDisabled"
      :aria-disabled="
        isEffectivelyDisabled && isFocusableDisabled ? 'true' : undefined
      "
      :readonly="(isEffectivelyDisabled && isFocusableDisabled) || undefined"
      :aria-describedby="ariaDescribedBy"
      :aria-required="isEffectivelyRequired ? 'true' : undefined"
      :aria-invalid="statusType === 'error' || !isInputValid ? 'true' : undefined"
      :aria-busy="isBusy || undefined"
      :class="inputClass"
      @input="handleNativeInput"
      @change="handleNativeInput"
      @focus="handleFocus"
      @blur="handleBlur"
      @keydown="handleKeyDown" />
    <span
      v-if="showsOverlay"
      aria-hidden="true"
      :dir="getLocaleDirection(locale)" class="astryx-text__page-align" :class="overlayClass">
      {{ overlayText }}
    </span>
  </span>
  <VisuallyHidden as="div" role="alert" aria-live="assertive">
    {{ alertMessage }}
  </VisuallyHidden>
</template>

<script setup lang="ts">
import {getLocaleDirection} from '../../i18n';
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DateTimeInput/NativeDateSegment.tsx（379 行）

/**
 * @file NativeDateSegment.vue
 * @input id / value / placeholder / min / max / isDateDisabled / 禁用与状态 props
 * @output DateTimeInput 原生表面的日期半段：日历图标按钮 + `<input type="date">`
 *   + 自绘 overlay 文本 + VisuallyHidden 拒绝播报。
 * @position DateTimeInput 原生表面的内部控件（对应官方 NativeDateSegment）。
 *
 * 官方语义：输入 UNCONTROLLED（挂载写一次，未聚焦时才同步外部 value；
 * iOS 在 picker 打开时写值会让 sheet 失联）；原生 input/change 事件都读；
 * 超范围日期被拒绝（min/max 只是校验标志）并在 Enter/blur 后显示；
 * 拒绝消息通过 `rejection` 事件交给父组件作为字段状态。
 *
 */

import {computed, inject, nextTick, onMounted, ref, ssrContextKey, watch} from 'vue';
import {themeProps} from '../../utils';
import {withholdCallerHandlers} from '../../utils/disabledInteraction';
import {Icon} from '../Icon';
import {VisuallyHidden} from '../VisuallyHidden';
import {
  DATE_FORMAT_LONG,
  formatSharedDate,
  plainDateFromISO,
  plainDateToISO,
  type ISODateString,
  type PlainDate,
} from './DateTimeInput.dateUtils';
import {hasEditableDateSegments} from '../DateInput';
import {TOUCH_QUERY, useMediaQuery} from '../../composables';
import {registerEnglishFallback, useComponentTranslator, useLocale} from '../../i18n';
import dateEnglish from '../../i18n/generated-english/DateInput/NativeDateField.generated';
import errorEnglish from '../../i18n/generated-english/DateInput/useTypedDate.generated';

registerEnglishFallback(dateEnglish);
registerEnglishFallback(errorEnglish);

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const props = withDefaults(
  defineProps<{
    id: string;
    value?: string;
    placeholder: string;
    min?: string;
    max?: string;
    isDateDisabled: (date: PlainDate) => boolean;
    isEffectivelyDisabled: boolean;
    isFocusableDisabled?: boolean;
    isEffectivelyRequired?: boolean;
    isBusy?: boolean;
    statusType?: 'warning' | 'error' | 'success';
    ariaDescribedBy?: string;
    alertMessage: string;
    controlProps?: Record<string, unknown>;
  }>(),
  {
    value: undefined,
    min: undefined,
    max: undefined,
    isFocusableDisabled: true,
    isEffectivelyRequired: false,
    isBusy: false,
    statusType: undefined,
    ariaDescribedBy: undefined,
    controlProps: undefined,
  },
);

const emit = defineEmits<{
  'update:value': [value: ISODateString | undefined];
  rejection: [message: string | null];
}>();

const t = useComponentTranslator();
const locale = useLocale();
const openCalendarLabel = computed(() => t('@astryx.dateInput.openCalendar'));

const inputEl = ref<HTMLInputElement | null>(null);
// SSR 才在 vnode 上输出初始 value；客户端任何 `value` dynamic prop 都会在
// 每次 patch 写 DOM（Vue runtime 对 value 特判），破坏官方 uncontrolled/iOS
// picker 语义。客户端初始值与后续同步都走 mounted/effect 的 imperative write。
const isSSR = inject(ssrContextKey, null) != null;
const isFocused = ref(false);
const isSegmentEditable = ref(false);
const isTouchPointer = useMediaQuery(TOUCH_QUERY, false);

function formatBound(iso: string): string {
  return formatSharedDate(plainDateFromISO(iso), DATE_FORMAT_LONG, locale.value);
}

function rejectionMessageFor(date: string): string {
  const {min, max} = props;
  if ((min != null && date < min) || (max != null && date > max)) {
    if (min != null && max != null) {
      return t('@astryx.dateInput.outOfRangeDate', {bounds: 'both', min: formatBound(min), max: formatBound(max)});
    }
    if (min != null) return t('@astryx.dateInput.outOfRangeDate', {bounds: 'min', min: formatBound(min)});
    if (max != null) return t('@astryx.dateInput.outOfRangeDate', {bounds: 'max', max: formatBound(max)});
  }
  return t('@astryx.dateInput.outOfRangeDate', {bounds: 'other'});
}

const nativeValue = computed(() =>
  props.value && ISO_DATE.test(props.value) ? props.value : '',
);

let valueAtFocus: string | null = null;

const refusedHeld = ref<string | null>(null);
const refusedShown = ref<string | null>(null);
const rejectionCommits = ref(0);
const isLocked = computed(() => props.isEffectivelyDisabled || props.isBusy);

const rejectionMessage = computed<string | null>(() =>
  isLocked.value || refusedShown.value === null ? null : rejectionMessageFor(refusedShown.value),
);

const isInputValid = computed(() => rejectionMessage.value == null);

const overlayText = computed(() =>
  nativeValue.value
    ? formatBound(nativeValue.value)
    : props.placeholder,
);
const showsOverlay = computed(
  () => overlayText.value !== '' && !(isFocused.value && isSegmentEditable.value),
);

watch(rejectionMessage, message => emit('rejection', message), {immediate: true});
watch([nativeValue, rejectionCommits], ([next, epoch], [previous, previousEpoch]) => {
  if (next === previous) return;
  if (epoch === previousEpoch) clearRejection();
  if (!isFocused.value) void nextTick(syncNativeValue);
});

const lastCommit = ref<{text: string; epoch: number} | null>(null);
const commitEpoch = ref(0);
const prevValue = ref(props.value);
watch(
  () => props.value,
  next => {
    if (next !== prevValue.value) {
      prevValue.value = next;
      if (!isFocused.value) commitEpoch.value += 1;
    }
  },
);

function clearRejection(): void {
  refusedHeld.value = null;
  refusedShown.value = null;
}

function refuse(date: PlainDate): void {
  refusedHeld.value = plainDateToISO(date);
}

function commit(): void {
  if (isLocked.value) return;
  rejectionCommits.value += 1;
  if (refusedHeld.value !== null) {
    refusedShown.value = refusedHeld.value;
    refusedHeld.value = null;
  }
}

function commitValue(newText: string): void {
  if (props.isEffectivelyDisabled) return;
  const last = lastCommit.value;
  if (
    last !== null &&
    last.epoch === commitEpoch.value &&
    last.text === newText
  ) {
    return;
  }
  if (!newText) {
    lastCommit.value = {text: newText, epoch: commitEpoch.value};
    clearRejection();
    if (props.value !== undefined) emit('update:value', undefined);
    return;
  }
  const parsed = parseIsoDate(newText);
  if (parsed == null) return;
  if (props.isDateDisabled(parsed)) {
    refuse(parsed);
    return;
  }
  clearRejection();
  lastCommit.value = {text: newText, epoch: commitEpoch.value};
  const iso = plainDateToISO(parsed);
  if (iso !== props.value) emit('update:value', iso);
}

function parseIsoDate(text: string): PlainDate | null {
  if (!ISO_DATE.test(text)) return null;
  try {
    return plainDateFromISO(text);
  } catch {
    return null;
  }
}

function handleNativeInput(event: Event): void {
  commitValue((event.target as HTMLInputElement).value);
}

function handleFocus(event: FocusEvent): void {
  valueAtFocus = nativeValue.value;
  isSegmentEditable.value = hasEditableDateSegments(isTouchPointer.value);
  isFocused.value = true;
  const caller = props.controlProps?.onFocus;
  if (typeof caller === 'function') caller(event);
}

function handleBlur(event: FocusEvent): void {
  const domValue = inputEl.value?.value;
  const valueChangedWhileFocused = valueAtFocus !== null && valueAtFocus !== nativeValue.value;
  valueAtFocus = null;
  isFocused.value = false;
  if (!valueChangedWhileFocused && refusedShown.value === null && refusedHeld.value === null &&
      domValue !== undefined && domValue !== nativeValue.value) {
    commitValue(domValue);
  }
  lastCommit.value = null;
  commit();
  void nextTick(() => {if (!isFocused.value) syncNativeValue();});
  const caller = props.controlProps?.onBlur;
  if (typeof caller === 'function') caller(event);
}

function handleKeyDown(event: KeyboardEvent): void {
  if (event.key === 'Enter') commit();
  const caller = props.controlProps?.onKeyDown ?? props.controlProps?.onKeydown;
  if (typeof caller === 'function') caller(event);
}

function syncNativeValue(): void {
  const input = inputEl.value;
  if (input != null && input.value !== nativeValue.value) {
    input.value = nativeValue.value;
  }
}

function openPicker(): void {
  if (props.isEffectivelyDisabled) return;
  const input = inputEl.value;
  if (input == null) return;
  input.focus();
  const maybeShow = (input as HTMLInputElement & {showPicker?: () => void})
    .showPicker;
  if (typeof maybeShow === 'function') {
    try {
      maybeShow.call(input);
    } catch {
      // focus 已是兜底
    }
  }
}

onMounted(() => {
  syncNativeValue();
});

// ---------------------------------------------------------------------------
// 样式 / 属性
// ---------------------------------------------------------------------------
const toggleIconTheme = computed(() =>
  themeProps('date-time-input-toggle-icon', {state: 'collapsed'}),
);

const iconButtonClass = computed(() => ({
  'astryx-date-time-input__native-icon-button': true,
  'astryx-date-time-input__native-icon-button--disabled':
    props.isEffectivelyDisabled,
}));

const inputClass = computed(() => ({
  'astryx-date-time-input__native-input': true,
  'astryx-date-time-input__native-input--text-hidden': showsOverlay.value,
  'astryx-date-time-input__native-input--disabled': props.isEffectivelyDisabled,
  'astryx-date-time-input__native-input--invalid': !isInputValid.value,
}));

const overlayClass = computed(() => ({
  'astryx-date-time-input__native-overlay': true,
  'astryx-date-time-input__native-overlay--value': !!nativeValue.value,
  'astryx-date-time-input__native-overlay--placeholder': !nativeValue.value,
  'astryx-date-time-input__native-overlay--disabled':
    props.isEffectivelyDisabled,
  'astryx-date-time-input__native-overlay--invalid':
    !isInputValid.value && !!nativeValue.value,
}));

const inputProps = computed(() => {
  const raw = {...(props.controlProps ?? {})};
  const skip = new Set([
    'aria-describedby',
    'aria-required',
    'aria-invalid',
    'aria-busy',
    'aria-disabled',
    'readonly',
    'onFocus',
    'onBlur',
    'onKeyDown',
    'onKeydown',
  ]);
  for (const key of skip) delete raw[key];
  if (isSSR) raw.value = nativeValue.value;
  return withholdCallerHandlers(raw, props.isEffectivelyDisabled);
});

defineExpose({
  el: inputEl,
  focus: () => inputEl.value?.focus(),
  openPicker,
});
</script>

<style src="./nativePickerSegment.css"></style>
