<template>
  <button
    type="button"
    :aria-disabled="isEffectivelyDisabled || undefined"
    :aria-label="openPickerLabel"
    tabindex="-1"
    :class="iconButtonClass"
    @click="openPicker">
    <Icon
      icon="clock"
      size="sm"
      color="secondary"
      v-bind="iconThemeProps ?? {}" />
  </button>
  <span class="astryx-date-time-input__native-slot">
    <input
      ref="inputEl"
      v-bind="inputProps"
      :dir="(inputProps.dir as string | undefined) ?? getLocaleDirection(locale)"
      class="astryx-text__page-align"
      :id="id"
      type="time"
      :min="min"
      :max="max"
      step="60"
      :disabled="isEffectivelyDisabled && !isFocusableDisabled"
      :aria-disabled="
        isEffectivelyDisabled && isFocusableDisabled ? 'true' : undefined
      "
      :readonly="(isEffectivelyDisabled && isFocusableDisabled) || undefined"
      :aria-label="resolvedInputLabel"
      :aria-labelledby="ariaLabelledBy"
      :aria-describedby="ariaDescribedBy"
      :aria-required="isEffectivelyRequired ? 'true' : undefined"
      :aria-invalid="statusType === 'error' || isRejected ? 'true' : undefined"
      :aria-busy="isBusy || undefined"
      :autofocus="hasAutoFocus"
      :data-autofocus="hasAutoFocus || undefined"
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
// 移植自 @astryxdesign/core@0.7.17 src/DateTimeInput/NativeTimeSegment.tsx（399 行）

/**
 * @file NativeTimeSegment.vue
 * @input id / value / placeholder / inputLabel / openPickerLabel / min / max /
 *   hourFormat / 禁用与状态 props
 * @output DateTimeInput 原生表面的时间半段：时钟图标按钮 + `<input type="time">`
 *   + 自绘 overlay 文本（`formatLocaleTime`）+ 拒绝播报。
 * @position DateTimeInput 原生表面的内部控件（对应官方 NativeTimeSegment）。
 *
 * 官方语义：输入 UNCONTROLLED、原生 input/change 都读；外部值只在未聚焦时同步；
 * 超出 min/max 的时间被拒绝并在 blur/Enter 后显示（`isRejected`）；
 * `step=60` 让原生控件不出现秒级步进。
 *
 */

import {computed, inject, nextTick, onMounted, ref, ssrContextKey, watch} from 'vue';
import {Icon} from '../Icon';
import {VisuallyHidden} from '../VisuallyHidden';
import {hasEditableDateSegments} from '../DateInput';
import {isCoarsePointer} from '../../composables/mediaQuery';
import {useLocale} from '../../i18n';
import {formatLocaleTime, type HourFormat} from '../../utils/timeFormat';
import {
  formatISOTime,
  isTimeInRange,
  parseISOTime,
  type ISOTimeString,
} from '../../utils/timeParser';

const FRACTIONAL_SECONDS = /\.\d+$/;

function normalizeNativeTime(value: string | undefined): string {
  if (!value) return '';
  const withoutFraction = value.replace(FRACTIONAL_SECONDS, '');
  const parsed = parseISOTime(withoutFraction);
  return parsed ? formatISOTime(parsed, false) : '';
}

const props = withDefaults(
  defineProps<{
    id: string;
    value?: string;
    placeholder: string;
    inputLabel?: string;
    openPickerLabel: string;
    ariaLabelledBy?: string;
    hasAutoFocus?: boolean;
    iconThemeProps?: Record<string, unknown>;
    min?: string;
    max?: string;
    hourFormat?: HourFormat;
    isEffectivelyDisabled: boolean;
    isFocusableDisabled?: boolean;
    isEffectivelyRequired?: boolean;
    isBusy?: boolean;
    isRejected: boolean;
    statusType?: 'warning' | 'error' | 'success';
    ariaDescribedBy?: string;
    alertMessage: string;
    controlProps?: Record<string, unknown>;
  }>(),
  {
    value: undefined,
    inputLabel: undefined,
    ariaLabelledBy: undefined,
    hasAutoFocus: false,
    iconThemeProps: undefined,
    min: undefined,
    max: undefined,
    hourFormat: '12h',
    isFocusableDisabled: true,
    isEffectivelyRequired: false,
    isBusy: false,
    statusType: undefined,
    ariaDescribedBy: undefined,
    controlProps: undefined,
  },
);

const emit = defineEmits<{
  'update:value': [value: ISOTimeString | undefined];
  rejectedChange: [isRejected: boolean];
  commit: [];
}>();


const inputEl = ref<HTMLInputElement | null>(null);
// 同 NativeDateSegment：value 只在 SSR vnode 输出；客户端初始/后续写值都
// imperative，避免 Vue 对 value prop 的每次 patch 在 picker 打开时写 DOM。
const isSSR = inject(ssrContextKey, null) != null;
const isFocused = ref(false);
const isSegmentEditable = ref(false);
const locale = useLocale();
let valueAtFocus: string | null = null;

const nativeValue = computed(() => normalizeNativeTime(props.value));
const overlayText = computed(() =>
  nativeValue.value
    ? formatLocaleTime(nativeValue.value as ISOTimeString, locale.value, props.hourFormat, false)
    : props.placeholder,
);
const showsOverlay = computed(
  () => overlayText.value !== '' && !(isFocused.value && isSegmentEditable.value),
);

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
    emit('rejectedChange', false);
    if (props.value !== undefined) emit('update:value', undefined);
    return;
  }
  const normalized = normalizeNativeTime(newText);
  if (!normalized) return;
  if (
    !isTimeInRange(
      normalized as ISOTimeString,
      props.min as ISOTimeString | undefined,
      props.max as ISOTimeString | undefined,
    )
  ) {
    emit('rejectedChange', true);
    return;
  }
  emit('rejectedChange', false);
  lastCommit.value = {text: newText, epoch: commitEpoch.value};
  if (normalized !== props.value) emit('update:value', normalized as ISOTimeString);
}

function handleNativeInput(event: Event): void {
  commitValue((event.target as HTMLInputElement).value);
}

function handleFocus(event: FocusEvent): void {
  valueAtFocus = nativeValue.value;
  isSegmentEditable.value = hasEditableDateSegments(isCoarsePointer(inputEl.value?.ownerDocument.defaultView));
  isFocused.value = true;
  const onFocus = props.controlProps?.onFocus;
  if (typeof onFocus === 'function') onFocus(event);
}

function handleBlur(event: FocusEvent): void {
  const domValue = inputEl.value?.value;
  const valueChangedWhileFocused = valueAtFocus !== null && valueAtFocus !== nativeValue.value;
  valueAtFocus = null;
  isFocused.value = false;
  if (!valueChangedWhileFocused && !props.isRejected && domValue !== undefined && domValue !== nativeValue.value) {
    commitValue(domValue);
  }
  lastCommit.value = null;
  emit('commit');
  void nextTick(() => {if (!isFocused.value) syncNativeValue();});
  const onBlur = props.controlProps?.onBlur;
  if (typeof onBlur === 'function') onBlur(event);
}

function handleKeyDown(event: KeyboardEvent): void {
  // 官方 NativeTimeSegment：Enter 总是走 onCommit；disabled 的表单提交拦截
  // 由使用方经 controlProps 链入（TimeInput 的 preventDisabledEnter），不是
  // segment 自己的分支。commitSurface/useTypedTime 内部会按 disabled 拦截。
  if (event.key === 'Enter') {
    emit('commit');
  }
  const onKeyDown = props.controlProps?.onKeydown ?? props.controlProps?.onKeyDown;
  if (typeof onKeyDown === 'function') onKeyDown(event);
}

function syncNativeValue(): void {
  const input = inputEl.value;
  if (input != null && input.value !== nativeValue.value) {
    input.value = nativeValue.value;
  }
}

watch(nativeValue, () => {
  if (!isFocused.value) void nextTick(syncNativeValue);
});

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
  if (props.hasAutoFocus) inputEl.value?.focus();
});

const iconButtonClass = computed(() => ({
  'astryx-date-time-input__native-icon-button': true,
  'astryx-date-time-input__native-icon-button--disabled':
    props.isEffectivelyDisabled,
}));

const inputClass = computed(() => ({
  'astryx-date-time-input__native-input': true,
  'astryx-date-time-input__native-input--text-hidden': showsOverlay.value,
  'astryx-date-time-input__native-input--disabled': props.isEffectivelyDisabled,
  'astryx-date-time-input__native-input--invalid': props.isRejected,
}));

const overlayClass = computed(() => ({
  'astryx-date-time-input__native-overlay': true,
  'astryx-date-time-input__native-overlay--value': !!nativeValue.value,
  'astryx-date-time-input__native-overlay--placeholder': !nativeValue.value,
  'astryx-date-time-input__native-overlay--disabled':
    props.isEffectivelyDisabled,
  'astryx-date-time-input__native-overlay--invalid':
    props.isRejected && !!nativeValue.value,
}));

const resolvedInputLabel = computed(() => {
  const label = props.controlProps?.['aria-label'];
  return !props.ariaLabelledBy && props.inputLabel ? props.inputLabel :
    typeof label === 'string' ? label : undefined;
});

const inputProps = computed(() => {
  const raw = {...(props.controlProps ?? {})};
  const skip = new Set([
    'aria-describedby',
    'aria-required',
    'aria-invalid',
    'aria-busy',
    'aria-disabled',
    'readonly',
    'aria-label',
    'aria-labelledby',
    'onFocus',
    'onBlur',
    'onKeydown',
    'onKeyDown',
  ]);
  for (const key of skip) delete raw[key];
  if (isSSR) raw.value = nativeValue.value;
  return raw;
});

defineExpose({
  el: inputEl,
  focus: () => inputEl.value?.focus(),
  openPicker,
});
</script>

<style src="./nativePickerSegment.css"></style>
