<template>
  <Field v-bind="fieldBindings">
    <div
      ref="controlEl"
      v-bind="rowTheme"
      class="astryx-date-time-input__row"
      :class="[nativeRowClass, controlClassName]"
      :style="controlStyle">
      <!-- Date segment（原生 <input type="date">） -->
      <div
        v-bind="dateSegmentTheme"
        class="astryx-date-time-input__segment"
        :class="dateSegmentClasses">
        <NativeDateSegment
          ref="nativeDateSegment"
          :id="dateInputId"
          :value="valueParts.date"
          :placeholder="resolvedPlaceholder"
          :min="calendarMin"
          :max="calendarMax"
          :is-date-disabled="isDateDisabled"
          :is-effectively-disabled="isEffectivelyDisabled"
          :is-focusable-disabled="true"
          :is-effectively-required="isEffectivelyRequired"
          :is-busy="isBusy"
          :status-type="dateStatus?.type"
          :aria-described-by="ariaDescribedBy"
          :alert-message="dateAlertMessage"
          :control-props="controlAttrs"
          @update:value="handleNativeDateChange"
          @rejection="handleDateRejection" />
        <InputClearButton
          v-if="hasClear && currentValue !== undefined && !isEffectivelyDisabled"
          :label="clearLabel"
          :onClick="handleClear" />
        <Spinner v-if="isBusy" size="sm" aria-hidden="true" />
      </div>

      <!-- Time segment（原生 <input type="time">） -->
      <div
        v-bind="timeSegmentTheme"
        class="astryx-date-time-input__segment"
        :class="timeSegmentClasses">
        <NativeTimeSegment
          :id="timeInputId"
          :value="nativeTimeValue"
          :placeholder="timePlaceholder"
          :input-label="resolvedTimeLabel"
          :open-picker-label="openTimePickerLabel"
          :icon-theme-props="clockIconTheme"
          :min="timeMin"
          :max="timeMax"
          :hour-format="resolvedHourFormat"
          :is-effectively-disabled="isEffectivelyDisabled"
          :is-focusable-disabled="true"
          :is-effectively-required="isEffectivelyRequired"
          :is-busy="isBusy"
          :is-rejected="isNativeTimeRejected"
          :status-type="timeStatus?.type"
          :aria-described-by="ariaDescribedBy"
          :alert-message="timeAlertMessage"
          @update:value="handleNativeTimeChange"
          @rejected-change="typedTime.setSurfaceRejected"
          @commit="typedTime.commitSurface" />
      </div>
    </div>
    <Tooltip
      v-if="showsDisabledMessage"
      :id="disabledMessageID"
      :anchor="controlEl"
      :content="disabledMessage"
      focus-trigger="always"
      placement="above" />
  </Field>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DateTimeInput/DateTimeInput.tsx（2235 行，
// nativeMode 分支）+ NativeDateSegment.tsx + NativeTimeSegment.tsx

/**
 * @file DateTimeInputNativeField.vue
 * @input DateTimeInputProps
 * @output DateTimeInput 的原生表面：同一 Field 外壳与 row → 日期段
 *   （`<input type="date">`）+ 时间段（`<input type="time">`）；无 popover。
 * @position DateTimeInput.vue 在日期和时间都使用系统选择器时选用此表面。
 *
 * 官方语义：日期与时间各自 UNCONTROLLED；时间可以先于日期被选择（date 未定前
 * 作为本地 draft 保留，日期提交时一并写出）；min/max 在提交时校验（原生控件
 * 只是校验标志），拒绝消息成为字段状态；清除同时清草稿。
 *
 * TEMP-PENDING：乐观 changeAction 用本地 pending 状态表达。
 */

import {computed, ref, useId, watch} from 'vue';
import {useNativeDateRejectionStatus} from '../../composables/useEntryErrorReport';
import {useTypedTime} from '../../composables/useTypedTime';
import {themeProps, toStyle} from '../../utils';
import {joinAriaIDs} from '../../utils/inputAria';
import {Tooltip} from '../Tooltip';
import {
  Field,
  InputClearButton,
  inputWrapperClasses,
  useResolvedRequired,
  type FieldProps,
} from '../Field';
import {Spinner} from '../Spinner';
import {useFormLayoutContext} from '../FormLayout';
import {useBusyAnnouncement} from '../../composables/useBusyAnnouncement';
import {useDateTimeInputValue} from './useDateTimeInputValue';
import {useDateTimeInputAttrs} from './useDateTimeInputAttrs';
import NativeDateSegment from './NativeDateSegment.vue';
import NativeTimeSegment from './NativeTimeSegment.vue';
import {
  registerEnglishFallback,
  useComponentTranslator,
  useLocale,
} from '../../i18n';
import english from '../../i18n/generated-english/DateTimeInput/DateTimeInput.generated';
import {
  type ISODateString,
  type ISOTimeString,
  adjustTime,
  combineDateTime,
  formatSharedDate,
  getDefaultTime,
  isTimeInRange,
  plainDateFromISO,
  resolveHourFormat,
  splitDateTime,
  useCalendarConstraints,
  DATE_FORMAT_LONG,
} from './DateTimeInput.dateUtils';
import type {DateTimeInputProps} from './DateTimeInput.types';

registerEnglishFallback(english);

defineOptions({name: 'AstryxDateTimeInputNativeField', inheritAttrs: false});

const props = withDefaults(
  defineProps<DateTimeInputProps>(),
  {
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
    calendar: 'gregory',
    timePlaceholder: undefined,
    timeLabel: undefined,
    size: 'md',
    numberOfMonths: 1,
    weekStartsOn: 0,
    nativePicker: undefined,
    presentation: undefined,
  },
);

const t = useComponentTranslator();
const formLayout = useFormLayoutContext();
const entryErrorBehavior = computed(() => props.entryErrorBehavior ?? formLayout.value.defaultEntryErrorBehavior ?? 'complete');
const locale = useLocale();

const {container, inputAttrs} = useDateTimeInputAttrs(props);
const controlAttrs = computed(() => ({
  ...inputAttrs.value.rest,
  'aria-labelledby': controlLabelledBy.value,
  onBlur: inputAttrs.value.onBlur,
  onFocus: inputAttrs.value.onFocus,
  onClick: isEffectivelyDisabled.value ? undefined : inputAttrs.value.onClick,
  onKeyDown: inputAttrs.value.onKeyDown,
}));

// ---- ids ----------------------------------------------------------------
const generatedId = useId();
const dateInputId = computed(
  () => inputAttrs.value.id ?? generatedId,
);
const fieldLabelID = useId();
const timeInputId = useId();
const descriptionID = useId();
const statusMessageID = useId();
const disabledMessageID = useId() + '-description';
const controlEl = ref<HTMLElement | null>(null);

const resolvedPlaceholder = computed(
  () => props.placeholder ?? t('@astryx.dateTimeInput.placeholder'),
);
const timePlaceholder = computed(
  () => props.timePlaceholder ?? t('@astryx.dateTimeInput.timePlaceholder'),
);
const resolvedTimeLabel = computed(
  () =>
    props.timeLabel ??
    t('@astryx.dateTimeInput.timeSuffix', {label: props.label}),
);
const openTimePickerLabel = computed(() =>
  t('@astryx.dateTimeInput.openTimePicker', {label: resolvedTimeLabel.value}),
);
const clearLabel = computed(() =>
  t('@astryx.dateInput.clear', {label: props.label}),
);

const resolvedHourFormat = computed(() =>
  resolveHourFormat(locale.value, props.hourFormat),
);

// ---- 值 ----------------------------------------------------------------
const nativeDateSegment = ref<InstanceType<typeof NativeDateSegment> | null>(null);
const {currentValue, isBusy, fireChange} = useDateTimeInputValue();
useBusyAnnouncement(() => isBusy.value, () => t('@astryx.spinner.loading'),
  () => nativeDateSegment.value?.el);

const isEffectivelyRequired = useResolvedRequired({
  isRequired: () => props.isRequired,
  isOptional: () => props.isOptional,
});

const isEffectivelyDisabled = computed(
  () => props.isDisabled || props.isLoading,
);

const minParts = computed(() => splitDateTime(props.min));
const maxParts = computed(() => splitDateTime(props.max));
const valueParts = computed(() => splitDateTime(currentValue.value));

const calendarMin = computed(() => minParts.value.date);
const calendarMax = computed(() => maxParts.value.date);
const constraints = useCalendarConstraints(() => ({
  min: calendarMin.value,
  max: calendarMax.value,
  dateConstraints: props.dateConstraints,
}));
const isDateDisabled = constraints.isDateDisabled;

const timeMin = computed<ISOTimeString | undefined>(() => {
  if (!minParts.value.date || !minParts.value.time || !valueParts.value.date) {
    return undefined;
  }
  return valueParts.value.date === minParts.value.date
    ? minParts.value.time
    : undefined;
});
const timeMax = computed<ISOTimeString | undefined>(() => {
  if (!maxParts.value.date || !maxParts.value.time || !valueParts.value.date) {
    return undefined;
  }
  return valueParts.value.date === maxParts.value.date
    ? maxParts.value.time
    : undefined;
});

// 时间草稿：日期尚未确定时保留用户先选的时间
const nativeTimeDraft = ref<ISOTimeString | undefined>(undefined);
const previousNativeValue = ref(currentValue.value);
watch(currentValue, next => {
  if (next !== previousNativeValue.value) {
    previousNativeValue.value = next;
    if (nativeTimeDraft.value !== undefined) nativeTimeDraft.value = undefined;
  }
});

const nativeTimeValue = computed(
  () => nativeTimeDraft.value ?? valueParts.value.time,
);

// ---- 状态 --------------------------------------------------------------
const dateRejectionMessage = ref<string | null>(null);
const {
  fieldStatus: dateStatus,
  alertMessage: dateAlertMessage,
} = useNativeDateRejectionStatus(
  dateRejectionMessage,
  () => props.status,
  () => props.onEntryErrorChange != null,
  true,
);
const invalidTimeMessage = computed(() => t('@astryx.timeInput.invalidTime'));
const typedTime = useTypedTime({
  value: () => valueParts.value.time,
  locale,
  hourFormat: resolvedHourFormat,
  hasSeconds: () => props.hasSeconds,
  min: timeMin,
  max: timeMax,
  isDisabled: false,
  isLocked: () => isEffectivelyDisabled.value || isBusy.value,
  hasTypedField: false,
  errorMessage: invalidTimeMessage,
  isStatusAnnounced: true,
  status: () => props.status,
  entryErrorBehavior,
});
const isNativeTimeRejected = typedTime.isSurfaceRejectionShown;
const timeStatus = computed(() => dateRejectionMessage.value !== null ? props.status : typedTime.fieldStatus.value);
const timeAlertMessage = computed(() => dateRejectionMessage.value !== null && typedTime.fieldStatus.value !== props.status
  ? invalidTimeMessage.value : typedTime.alertMessage.value);
const shownStatus = computed(() => dateRejectionMessage.value != null ? dateStatus.value : timeStatus.value);

function handleDateRejection(message: string | null): void {
  dateRejectionMessage.value = message;
}

// ---- 变更 --------------------------------------------------------------


function handleNativeDateChange(newDate: string | undefined): void {
  if (newDate === undefined) {
    fireChange(undefined);
    return;
  }
  const currentTime =
    valueParts.value.time ??
    nativeTimeDraft.value ??
    getDefaultTime(props.hasSeconds);
  let effectiveTime: ISOTimeString = currentTime;
  if (minParts.value.date && newDate === minParts.value.date && minParts.value.time) {
    if (!isTimeInRange(effectiveTime, minParts.value.time, undefined)) {
      effectiveTime = minParts.value.time;
    }
  }
  if (maxParts.value.date && newDate === maxParts.value.date && maxParts.value.time) {
    if (!isTimeInRange(effectiveTime, undefined, maxParts.value.time)) {
      effectiveTime = maxParts.value.time;
    }
  }
  const combined = combineDateTime(newDate as ISODateString, effectiveTime);
  if (combined) fireChange(combined);
}

function handleNativeTimeChange(newTime: string | undefined): void {
  if (newTime === undefined) {
    nativeTimeDraft.value = undefined;
    if (currentValue.value !== undefined) fireChange(undefined);
    return;
  }
  if (valueParts.value.date) {
    const combined = combineDateTime(
      valueParts.value.date,
      newTime as ISOTimeString,
    );
    if (combined) fireChange(combined);
    return;
  }
  nativeTimeDraft.value = newTime as ISOTimeString;
}

function handleClear(): void {
  nativeTimeDraft.value = undefined;
  // 官方 handleClear 不直接清 native date rejection：值被调用方接受并替换时，
  // NativeDateSegment 自己结束拒绝；受控调用方拒绝 clear 时拒绝态保留。
  fireChange(undefined);
}

// ---- aria / Field ------------------------------------------------------
const controlLabelledBy = computed(() => typeof inputAttrs.value.labelledBy === 'string'
  ? joinAriaIDs(fieldLabelID, inputAttrs.value.labelledBy)
  : undefined);

const showsDisabledMessage = computed(() => props.isDisabled && !!props.disabledMessage);

const ariaDescribedBy = computed(() => {
  const ids = [
    props.description ? descriptionID : null,
    shownStatus.value?.message ? statusMessageID : null,
    showsDisabledMessage.value ? disabledMessageID : null,
    inputAttrs.value.describedBy ?? null,
  ]
    .flatMap(value =>
      typeof value === 'string' ? value.trim().split(/\s+/) : [],
    )
    .filter(Boolean);
  const unique = ids.filter(
    (value, index, list) => list.indexOf(value) === index,
  );
  return unique.length > 0 ? unique.join(' ') : undefined;
});

const fieldProps = computed<FieldProps>(() => ({
  label: props.label,
  isLabelHidden: props.isLabelHidden,
  description: props.description,
  inputID: dateInputId.value,
  labelID: inputAttrs.value.labelledBy != null ? fieldLabelID : undefined,
  descriptionID: props.description ? descriptionID : undefined,
  isOptional: props.isOptional,
  isRequired: props.isRequired,
  isDisabled: props.isDisabled,
  status: shownStatus.value
    ? {
        type: shownStatus.value.type,
        message: shownStatus.value.message,
        messageID: shownStatus.value.message ? statusMessageID : undefined,
      }
    : undefined,
  statusVariant: 'detached',
  labelTooltip: props.labelTooltip,
  width: props.width,
}));

const fieldBindings = computed(() => ({
  ...container.value,
  ...fieldProps.value,
}));

// ---- 样式 --------------------------------------------------------------
const rowTheme = computed(() =>
  themeProps('date-time-input', {
    size: props.size,
    status: shownStatus.value?.type ?? null,
    disabled: props.isDisabled ? 'disabled' : null,
  }),
);

const nativeRowClass = 'astryx-date-time-input__row--native';

const dateSegmentTheme = computed(() =>
  themeProps('date-time-input-date-segment', {
    size: props.size,
    status: dateStatus.value?.type ?? null,
  }),
);

const timeSegmentTheme = computed(() =>
  themeProps('date-time-input-time-segment', {
    size: props.size,
    status: timeStatus.value?.type ?? null,
  }),
);

const dateSegmentClasses = computed(() => [
  ...inputWrapperClasses({
    size: props.size,
    status: dateStatus.value?.type ?? null,
    isTextField: true,
    isDisabled: isEffectivelyDisabled.value,
    hasStatusHoverShadow: !!dateStatus.value && !isEffectivelyDisabled.value,
    hasStatusFocusWithin: !!dateStatus.value,
    disabledFocusRing: isEffectivelyDisabled.value ? 'withinRing' : null,
  }),
  'astryx-date-time-input__date-wrapper',
]);

const timeSegmentClasses = computed(() => [
  ...inputWrapperClasses({
    size: props.size,
    status: timeStatus.value?.type ?? null,
    isTextField: true,
    isDisabled: isEffectivelyDisabled.value,
    hasStatusHoverShadow: !!timeStatus.value && !isEffectivelyDisabled.value,
    hasStatusFocusWithin: !!timeStatus.value,
    disabledFocusRing: isEffectivelyDisabled.value ? 'withinRing' : null,
  }),
  'astryx-date-time-input__time-wrapper',
]);

const clockIconTheme = computed(() =>
  themeProps('date-time-input-clock-icon'),
);

const controlStyle = computed(() => toStyle(props.controlXstyle, props.controlStyle));

/** 兼容官方 value 语义：日期文本格式化（隐藏表单域等内部用）。 */
const dateDisplayValue = computed(() => {
  const date = valueParts.value.date;
  return date
    ? formatSharedDate(plainDateFromISO(date), DATE_FORMAT_LONG, locale.value)
    : '';
});
void adjustTime;
void dateDisplayValue;

defineExpose({dateInputId, timeInputId, el: computed(() => nativeDateSegment.value?.el ?? null)});
</script>
