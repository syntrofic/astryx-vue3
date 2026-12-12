<template>
  <Field v-bind="fieldBindings">
    <div
      ref="controlEl"
      v-bind="rowTheme"
      class="astryx-date-time-input__row"
      :class="[controlClassName, usesNativeDate && 'astryx-date-time-input__row--native']"
      :style="controlStyle">
      <!-- Date segment -->
      <div
        ref="dateSegmentEl"
        v-bind="dateSegmentTheme"
        class="astryx-date-time-input__segment"
        :class="dateSegmentClasses">
        <NativeDateSegment
          v-if="usesNativeDate"
          ref="nativeDateSegment"
          :id="dateInputId"
          :value="valueParts.date"
          :placeholder="placeholder"
          :min="calendarMin"
          :max="calendarMax"
          :is-date-disabled="constraints.isDateDisabled"
          :is-effectively-disabled="isEffectivelyDisabled"
          :is-effectively-required="isEffectivelyRequired"
          :is-busy="isBusy"
          :status-type="dateFieldStatus?.type"
          :aria-described-by="ariaDescribedBy"
          :alert-message="nativeDateAlertMessage"
          :control-props="nativeDateControlAttrs"
          @update:value="handleNativeDateChange"
          @rejection="nativeDateRejection = $event" />
        <template v-else>
          <button
            type="button"
            class="astryx-date-time-input__icon-button"
            :class="isEffectivelyDisabled ? 'astryx-date-time-input__icon-button--disabled' : null"
            :aria-disabled="isEffectivelyDisabled || undefined"
            :aria-label="isCalendarOpen ? closeCalendarLabel : openCalendarLabel"
            @click="handleCalendarToggle">
            <Icon
              icon="calendar"
              size="sm"
              color="secondary"
              v-bind="toggleIconTheme" />
          </button>
          <input :dir="(controlAttrs.dir as string | undefined) ?? getLocaleDirection(locale)"
            v-bind="controlAttrs"
            :ref="setDateInputEl"
            :id="dateInputId"
            :name="typedDateField.hiddenFormValue === null ? formName : undefined"
            type="text"
            role="combobox"
            class="astryx-date-time-input__input astryx-text__page-align"
            :class="dateInputClasses"
            :value="dateDisplayValue"
            :placeholder="dateFormatHint ?? placeholder"
            :aria-labelledby="controlLabelledBy"
            :aria-disabled="isEffectivelyDisabled ? 'true' : undefined"
            :readonly="isEffectivelyDisabled || undefined"
            :aria-describedby="ariaDescribedBy"
            :aria-required="isEffectivelyRequired ? 'true' : undefined"
            :aria-invalid="dateAriaInvalid || undefined"
            :aria-busy="isBusy || undefined"
            :aria-expanded="isCalendarOpen"
            aria-haspopup="dialog"
            :aria-controls="isCalendarOpen ? calendarPopoverId : undefined"
            aria-autocomplete="none"
            autocomplete="off"
            @input="handleDateInputChange"
            @blur="handleDateBlur"
            @focus="handleDateFocus"
            @click="handleDateInputClick"
            @keydown="handleDateKeyDown" />
          <input v-if="typedDateField.hiddenFormValue !== null && formName != null" type="hidden"
            :name="formName" :form="formId" :value="typedDateField.hiddenFormValue" />
          <VisuallyHidden v-if="typedDateField.calendarDescription" :id="calendarDescriptionID">
            {{ typedDateField.calendarDescription }}
          </VisuallyHidden>
          <VisuallyHidden as="div" role="alert" aria-live="assertive">
            {{ dateAlertMessage }}
          </VisuallyHidden>
        </template>
        <InputClearButton
          v-if="hasClear && currentValue !== undefined && !isEffectivelyDisabled"
          :label="clearLabel"
          :onClick="handleClear" />
        <Spinner v-if="isBusy" size="sm" aria-hidden="true" />
      </div>

      <!-- Time segment -->
      <div
        ref="timeSegmentEl"
        v-bind="timeSegmentTheme"
        class="astryx-date-time-input__segment"
        :class="timeSegmentClasses"
        @click="handleTimeWrapperClick"
        @mouseup="handleTimeWrapperMouseUp">
        <div class="astryx-date-time-input__icon">
          <Icon
            icon="clock"
            size="sm"
            color="secondary"
            v-bind="clockIconTheme" />
        </div>
        <input :dir="getLocaleDirection(locale)"
          :ref="setTimeInputEl"
          :id="timeInputId"
          type="text"
          class="astryx-date-time-input__input astryx-text__page-align"
          :class="timeInputClasses"
          :value="timeDisplayValue"
          :placeholder="resolvedTimePlaceholder"
          :role="hasTimeOptions ? 'combobox' : undefined"
          :aria-expanded="hasTimeOptions ? isTimeOpen : undefined"
          :aria-controls="hasTimeOptions && isTimeOpen ? timeListboxId : undefined"
          :aria-autocomplete="hasTimeOptions ? 'list' : undefined"
          :aria-activedescendant="
            hasTimeOptions && isTimeOpen && activeTimeIndex >= 0 && activeTimeIndex < timeOptions.length
              ? timeOptionId(activeTimeIndex)
              : undefined
          "
          :aria-disabled="isEffectivelyDisabled ? 'true' : undefined"
          :readonly="isEffectivelyDisabled || undefined"
          :aria-label="resolvedTimeLabel"
          :aria-describedby="ariaDescribedBy"
          :aria-required="isEffectivelyRequired ? 'true' : undefined"
          :aria-invalid="timeAriaInvalid || undefined"
          :aria-busy="isBusy || undefined"
          @input="handleTimeInputChange"
          @focus="handleTimeFocus"
          @blur="handleTimeBlur"
          @keydown="handleTimeKeyDown"
          @click="handleTimeClick" />
        <VisuallyHidden as="div" role="alert" aria-live="assertive">
          {{ timeAlertMessage }}
        </VisuallyHidden>
      </div>
    </div>

    <!-- 日历弹层（关闭态 SSR 只输出惰性 template 哨兵） -->
    <DateCalendarPopover v-if="!usesNativeDate">
      <Calendar
        v-if="isCalendarOpen"
        :ref="setCalendarRef"
        mode="single"
        :value="valueParts.date ?? null"
        :min="calendarMin"
        :max="calendarMax"
        :date-constraints="dateConstraints"
        :number-of-months="numberOfMonths"
        :week-starts-on="weekStartsOn"
        :calendar="typedDateField.calendar"
        @change="handleCalendarChange" />
    </DateCalendarPopover>

    <!-- 预设时间列表（timeOptionInterval 开启时；关闭态只有 template 哨兵）。
         官方结构：外层定位 Layer（timePopover.render 第二参无 xstyle/offset——
         零 clearance、无角色）+ 内层 astryx-popover 表面（背景/shadow-low 由
         表面绘制，listbox 只有布局/max-height/overflow/padding/min-width）。 -->
    <Layer
      v-if="hasTimeOptions"
      :id="timeListboxLayerId"
      :open="isTimeOpen"
      :anchor="timeSegmentEl"
      placement="below"
      alignment="start"
      :light-dismiss="false"
      :dismiss-on-outside-press="false"
      :dismiss-on-escape="true"
      :return-focus="false"
      :has-entrance-animation="false"
      @update:open="handleTimeLayerToggle">
      <PopoverSurfaceBox :open="isTimeOpen" role="none" :has-close-button="false">
        <div
          v-if="isTimeOpen"
          ref="timeListboxEl"
          v-bind="timeListboxTheme"
          :id="timeListboxId"
          role="listbox"
          class="astryx-date-time-input__time-listbox"
          :aria-label="timeOptionsLabel">
          <div
            v-for="(option, index) in timeOptions"
            :id="timeOptionId(index)"
            :key="option.time"
              v-bind="timeOptionTheme"
            role="option"
            class="astryx-date-time-input__time-option"
            :class="[
              index === activeTimeIndex ? 'astryx-date-time-input__time-option--highlighted' : null,
              option.time === selectedOptionTime ? 'astryx-date-time-input__time-option--selected' : null,
            ]"
            :aria-selected="option.time === selectedOptionTime"
            tabindex="-1"
            @pointerdown.prevent
            @click="commitTimeOption(option.time)"
            @mouseenter="setHighlighted(index)">
            {{ option.label }}
          </div>
        </div>
      </PopoverSurfaceBox>
    </Layer>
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
import {getLocaleDirection} from '../../i18n';
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DateTimeInput/DateTimeInput.tsx（2235 行，
// PointerDateTimeField 主路径）。native / touch 表面在
// DateTimeInputNativeField.vue / TouchDateTimeField.vue，表面选择见 DateTimeInput.vue。

/**
 * @file DateTimeInputPointerField.vue
 * @input props：label/description/optional/required/disabled、value|defaultValue、
 *   min/max/dateConstraints、hasSeconds/hourFormat/timeIncrement/timeOptionInterval、
 *   hasClear、placeholder/timePlaceholder/timeLabel、size/status/width、calendar、
 *   numberOfMonths/weekStartsOn、presentation/nativePicker
 * @output 单标签下的日期 + 时间组合输入：Field 外壳 + `.astryx-date-time-input`
 *   （`data-size`/`data-status`/`data-disabled`）+ 日期段（日历按钮 + typed input
 *   + 清除/Spinner）+ 时间段（时钟图标 + typed input）+ 日历弹层 + 预设时间列表
 * @position Tier 3 输入控件。
 *
 * 受控/非受控（ADR-5 + docs/02 §4）：`value` 提供即受控；同时接受
 * `defaultValue`（Vue 增补）并 emit `update:value` / `change`。
 *
 * 已登记偏差 / TEMP-PENDING（详见 README 与 docs/parity/DateTimeInput.md）：
 * - Calendar 由并行批次移植；
 * - 原生 OS picker 与触摸底部弹层在各自文件实现；
 * - 状态 tooltip 待接到共享状态图标。
 */

import {
  computed,
  defineComponent,
  onBeforeUnmount,
  ref,
  shallowRef,
  useId,
  watch,
  type ComponentPublicInstance,
  type CSSProperties,
} from 'vue';
import {isFocusDetached, themeProps, toStyle} from '../../utils';
import {useInputContainer} from '../../composables/useInputContainer';
import {Tooltip} from '../Tooltip';
import {
  Field,
  InputClearButton,
  inputWrapperClasses,
  useResolvedRequired,
  type FieldProps,
} from '../Field';
import {Icon} from '../Icon';
import {Spinner} from '../Spinner';
import {VisuallyHidden} from '../VisuallyHidden';
import {Layer} from '../Layer';
import PopoverSurfaceBox from '../Popover/PopoverSurfaceBox.vue';
import {noteOutsideDismissal, watchOutsidePress} from '../Layer/outsidePress';
import {usePopover} from '../Popover';
import {useDateTimeInputValue} from './useDateTimeInputValue';
import {useDateTimeInputAttrs} from './useDateTimeInputAttrs';
import NativeDateSegment from './NativeDateSegment.vue';
import {Calendar} from '../Calendar';
import {
  registerEnglishFallback,
  resolveShownCalendar,
  useCalendarSystem,
  useComponentTranslator,
  useLocale,
} from '../../i18n';
import {useTypedDateField} from '../DateInput';
import {useFormLayoutContext} from '../FormLayout';
import {useAnnounce} from '../../composables/useAnnounce';
import {useBusyAnnouncement} from '../../composables/useBusyAnnouncement';
import {useHighlightedOptionScroll} from '../../composables/useHighlightedOptionScroll';
import {containsAlongFlatTree} from '../../composables/flatTree';
import {activeElementFor, isElement, isNode} from '../../composables/nodeType';
import {useTypedTime} from '../../composables/useTypedTime';
import {useNativeDateRejectionStatus} from '../../composables/useEntryErrorReport';
import {formatLocaleTime, parseLocaleTime, resolveHourFormat} from '../../utils/timeFormat';
import english from '../../i18n/generated-english/DateTimeInput/DateTimeInput.generated';
import {
  type CalendarSystem,
  type ISODateString,
  type ISOTimeString,
  adjustTime,
  combineDateTime,
  formatISOTime,
  getDefaultTime,
  isTimeInRange,
  parseISOTime,
  splitDateTime,
  useCalendarConstraints,
} from './DateTimeInput.dateUtils';
import type {DateTimeInputProps} from './DateTimeInput.types';

registerEnglishFallback(english);

defineOptions({name: 'AstryxDateTimeInputPointerField', inheritAttrs: false});

const props = withDefaults(defineProps<DateTimeInputProps & {usesNativeDate?: boolean}>(), {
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
  presentation: 'adaptive-native',
  usesNativeDate: false,
});

const {container, inputAttrs} = useDateTimeInputAttrs(props);
const controlAttrs = computed(() => inputAttrs.value.rest);

// ---- ids ----------------------------------------------------------------
const generatedId = useId();
const dateInputId = computed(
  () => inputAttrs.value.id ?? generatedId,
);
const fieldLabelID = useId();
const timeInputId = useId();
const descriptionID = useId();
const statusMessageID = useId();
const calendarDescriptionID = useId();
const controlEl = ref<HTMLElement | null>(null);
const disabledMessageID = useId() + '-description';
const timeListboxId = useId();
const timeListboxLayerId = useId();

// ---- i18n ---------------------------------------------------------------
const t = useComponentTranslator();
const formLayout = useFormLayoutContext();
const entryErrorBehavior = computed(() => props.entryErrorBehavior ?? formLayout.value.defaultEntryErrorBehavior ?? 'complete');
const locale = useLocale();
const announce = useAnnounce();
const openCalendarLabel = computed(() => t('@astryx.dateInput.openCalendar'));
const closeCalendarLabel = computed(() => t('@astryx.dateInput.closeCalendar'));
const dialogLabel = computed(() => t('@astryx.dateTimeInput.dialogLabel'));
const requiredText = computed(() => t('@astryx.field.required'));
const placeholder = computed(
  () => props.placeholder ?? t('@astryx.dateTimeInput.placeholder'),
);
const timePlaceholder = computed(
  () => props.timePlaceholder ?? t('@astryx.dateTimeInput.timePlaceholder'),
);
const clearLabel = computed(() =>
  t('@astryx.dateInput.clear', {label: props.label}),
);
const resolvedTimeLabel = computed(
  () => props.timeLabel ?? t('@astryx.dateTimeInput.timeSuffix', {label: props.label}),
);
const timeOptionsLabel = computed(() =>
  t('@astryx.dateTimeInput.timeOptionsLabel', {label: resolvedTimeLabel.value}),
);

// ---- 受控 / 非受控 -------------------------------------------------------
const {currentValue, committedValue, isPendingChange, isBusy, fireChange} = useDateTimeInputValue();

const isEffectivelyRequired = useResolvedRequired({
  isRequired: () => props.isRequired,
  isOptional: () => props.isOptional,
});

const isEffectivelyDisabled = computed(
  () => props.isDisabled || props.isLoading || (!props.usesNativeDate && isPendingChange.value),
);
const showsDisabledMessage = computed(
  () => props.isDisabled && !!props.disabledMessage,
);

const providerCalendar = useCalendarSystem(undefined, 'DateTimeInput');
const resolvedCalendar = computed<CalendarSystem>(() =>
  resolveShownCalendar(
    (props.calendar as CalendarSystem | undefined) ??
      providerCalendar.value ??
      'gregory',
    'DateTimeInput',
  ),
);

const resolvedHourFormat = computed(() =>
  resolveHourFormat(locale.value, props.hourFormat),
);

// ---- 值拆分 / 约束 -------------------------------------------------------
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

// ---- 键入草稿 ------------------------------------------------------------
const formName = computed(() => inputAttrs.value.rest.name as string | undefined);
const formId = computed(() => inputAttrs.value.rest.form as string | undefined);
const nativeDateControlAttrs = computed(() => ({
  ...controlAttrs.value,
  'aria-labelledby': controlLabelledBy.value,
  onBlur: inputAttrs.value.onBlur,
  onFocus: inputAttrs.value.onFocus,
  onClick: isEffectivelyDisabled.value ? undefined : inputAttrs.value.onClick,
  onKeyDown: inputAttrs.value.onKeyDown,
}));
const typedDateField = useTypedDateField({
  source: 'DateTimeInput',
  calendar: resolvedCalendar,
  format: 'date_long',
  min: calendarMin,
  max: calendarMax,
  isDateDisabled: constraints.isDateDisabled,
  value: () => splitDateTime(committedValue.value).date,
  shownValue: () => valueParts.value.date,
  onChange: date => handleDateChange(date, 'input'),
  onClear: () => { if (currentValue.value !== undefined) fireChange(undefined); },
  onTypedDate: date => calendarRef.value?.navigateTo?.(date),
  isDisabled: () => isEffectivelyDisabled.value || props.usesNativeDate,
  status: () => props.status,
  isStatusAnnounced: true,
  onEntryErrorChange: computed(() => props.onEntryErrorChange),
  hasPlaceholder: () => props.placeholder != null,
  entryErrorBehavior,
});
const dateDisplayValue = computed(() => typedDateField.displayValue);
const dateFormatHint = computed(() => typedDateField.formatHint);
const nativeDateSegment = shallowRef<InstanceType<typeof NativeDateSegment> | null>(null);
const nativeDateRejection = ref<string | null>(null);
const nativeDateStatus = useNativeDateRejectionStatus(
  nativeDateRejection,
  () => props.status,
  () => props.onEntryErrorChange != null,
  true,
);
const nativeDateAlertMessage = nativeDateStatus.alertMessage;
watch(() => props.usesNativeDate, usesNativeDate => {
  if (usesNativeDate) calendarPopover.hide();
  else nativeDateRejection.value = null;
});
const isDateInvalid = computed(() => props.usesNativeDate ? nativeDateStatus.isRejected.value : typedDateField.isInvalid);
const dateFieldStatus = computed(() => props.usesNativeDate ? nativeDateStatus.fieldStatus.value : typedDateField.fieldStatus);
const dateAlertMessage = computed(() => typedDateField.alertMessage);
const isTimeFocused = ref(false);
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
  hasTypedField: true,
  errorMessage: invalidTimeMessage,
  isStatusAnnounced: true,
  status: () => props.status,
  entryErrorBehavior,
});
const {pendingInput: pendingTimeText, isRejected: hasTimeRejection} = typedTime;
const timeAlertMessage = computed(() => isDateInvalid.value && typedTime.fieldStatus.value !== props.status
  ? invalidTimeMessage.value : typedTime.alertMessage.value);

const timeDisplayValue = computed(() => {
  if (pendingTimeText.value !== null) {
    return pendingTimeText.value;
  }
  return valueParts.value.time
    ? formatLocaleTime(
        valueParts.value.time,
        locale.value,
        resolvedHourFormat.value,
        props.hasSeconds,
      )
    : '';
});

const resolvedTimePlaceholder = computed(() => {
  if (isTimeFocused.value && !timeDisplayValue.value) {
    return resolvedHourFormat.value === '12h'
      ? t('@astryx.dateTimeInput.timeHint12h')
      : t('@astryx.dateTimeInput.timeHint24h');
  }
  return timePlaceholder.value;
});

// ---- popover / 时间列表状态 ---------------------------------------------
const dateSegmentEl = shallowRef<HTMLElement | null>(null);
const calendarPopover = usePopover(() => ({
  anchorRef: dateSegmentEl,
  dialogLabel: dialogLabel.value,
  closeButtonLabel: closeCalendarLabel.value,
  onHide: () => {
    const input = dateInputEl.value;
    if (!calendarPopover.isOpen && input?.isConnected && isFocusDetached(input.ownerDocument)) {
      input.focus({preventScroll: true});
    }
  },
}));
const isCalendarOpen = computed(() => calendarPopover.isOpen);
const calendarPopoverId = calendarPopover.id;
const DateCalendarPopover = defineComponent({
  setup(_, {slots}) {
    return () => calendarPopover.render(() => slots.default?.(), {
      placement: 'below',
      alignment: 'start',
    });
  },
});
const timeSegmentEl = shallowRef<HTMLElement | null>(null);
const timeListboxEl = shallowRef<HTMLElement | null>(null);
const dateInputEl = shallowRef<HTMLInputElement | null>(null);
useBusyAnnouncement(() => isBusy.value, () => t('@astryx.spinner.loading'),
  computed(() => props.usesNativeDate ? nativeDateSegment.value?.el : dateInputEl.value));
const timeInputEl = shallowRef<HTMLInputElement | null>(null);
const {onClick: forwardTimeWrapperClick, onMouseUp: handleTimeWrapperMouseUp} = useInputContainer({
  containerRef: timeSegmentEl,
  inputRef: timeInputEl,
  disabled: isEffectivelyDisabled,
});
const calendarRef = shallowRef<{navigateTo?: (iso: string) => void} | null>(
  null,
);

function setDateInputEl(
  el: Element | ComponentPublicInstance | null,
): void {
  dateInputEl.value = el && 'tagName' in el && el.tagName === 'INPUT' ? el as HTMLInputElement : null;
}
function setTimeInputEl(
  el: Element | ComponentPublicInstance | null,
): void {
  timeInputEl.value = el && 'tagName' in el && el.tagName === 'INPUT' ? el as HTMLInputElement : null;
}
function setCalendarRef(el: unknown): void {
  calendarRef.value = (el as {navigateTo?: (iso: string) => void}) ?? null;
}

const isTimeOpen = ref(false);
watch(isEffectivelyDisabled, disabled => {
  if (disabled) {
    calendarPopover.hide();
    cancelTimeOpening?.();
    isTimeOpen.value = false;
  }
});
const highlightedTimeIndex = ref(-1);
let timeHighlightFollowsTyping = false;
let isForwardingTimePointerClick = false;
let cancelTimeOpening: (() => void) | undefined;

watch(isTimeOpen, open => {
  if (!open) highlightedTimeIndex.value = -1;
}, {flush: 'sync'});
watch([isTimeOpen, timeSegmentEl], ([open, field], _, onCleanup) => {
  if (!open || !field) return;
  onCleanup(watchOutsidePress(field, path => path.includes(field) ||
    path.some(target => isElement(target) && target.id === timeListboxLayerId),
  () => { isTimeOpen.value = false; }, {root: field.getRootNode()}));
}, {flush: 'post'});

// ---- 变更 ----------------------------------------------------------------


function handleCalendarToggle(): void {
  if (!isEffectivelyDisabled.value) calendarPopover.toggle();
}

function handleDateInputClick(event: MouseEvent): void {
  if (isEffectivelyDisabled.value) return;
  if (!isCalendarOpen.value) calendarPopover.show({skipAutoFocus: true});
  inputAttrs.value.onClick?.(event);
}

function handleCalendarSelect(date: ISODateString): void {
  handleDateChange(date, 'calendar');
  typedDateField.reset();
}

/** Calendar 的 `change` 载荷（single 模式 = ISODateString）。 */
function handleCalendarChange(value: unknown): void {
  handleCalendarSelect(value as ISODateString);
}

function handleNativeDateChange(date: ISODateString | undefined): void {
  if (date === undefined) fireChange(undefined);
  else handleDateChange(date, 'input');
}

function handleDateChange(
  newDate: ISODateString,
  source: 'calendar' | 'input',
): void {
  const currentTime =
    valueParts.value.time ?? getDefaultTime(props.hasSeconds);
  let effectiveTime = currentTime;
  if (
    minParts.value.date &&
    newDate === minParts.value.date &&
    minParts.value.time &&
    !isTimeInRange(effectiveTime, minParts.value.time, undefined)
  ) {
    effectiveTime = minParts.value.time;
  }
  if (
    maxParts.value.date &&
    newDate === maxParts.value.date &&
    maxParts.value.time &&
    !isTimeInRange(effectiveTime, undefined, maxParts.value.time)
  ) {
    effectiveTime = maxParts.value.time;
  }
  const combined = combineDateTime(newDate, effectiveTime);
  if (combined) {
    fireChange(combined);
  }
  if (source === 'calendar') {
    calendarPopover.hide();
  }
}

function handleDateInputChange(event: Event): void {
  typedDateField.handleChange((event.target as HTMLInputElement).value);
}
function handleDateFocus(event: FocusEvent): void {
  typedDateField.handleFocus();
  inputAttrs.value.onFocus?.(event);
}
function handleDateBlur(event: FocusEvent): void {
  typedDateField.handleBlur();
  inputAttrs.value.onBlur?.(event);
}

function handleDateKeyDown(event: KeyboardEvent): void {
  if (isImeKey(event)) {
    return;
  }
  if (event.key === 'Escape' && isCalendarOpen.value) {
    event.preventDefault();
    calendarPopover.hide();
  } else if (
    (event.key === 'ArrowDown' || (event.altKey && event.key === 'ArrowDown')) &&
    !isCalendarOpen.value
  ) {
    event.preventDefault();
    if (!isEffectivelyDisabled.value) {
      calendarPopover.show({skipAutoFocus: true});
    }
  } else if (event.key === 'Enter' && (typedDateField.isPending || isEffectivelyDisabled.value)) {
    event.preventDefault();
    typedDateField.commit();
  }
  inputAttrs.value.onKeyDown?.(event);
}

function isImeKey(event: KeyboardEvent): boolean {
  return event.isComposing || event.keyCode === 229;
}

// ---- 时间 ----------------------------------------------------------------
const formatDisplayTime = (
  time: ISOTimeString,
  includeSeconds: boolean,
): string =>
  formatLocaleTime(
    time,
    locale.value,
    resolvedHourFormat.value,
    includeSeconds,
  );

const timeOptions = computed(() => {
  const interval = props.timeOptionInterval;
  if (interval === undefined || !Number.isInteger(interval) || interval < 1) {
    return [];
  }
  const options: {time: ISOTimeString; label: string}[] = [];
  for (let minutes = 0; minutes < 24 * 60; minutes += interval) {
    const time = formatISOTime(
      {
        hour: Math.floor(minutes / 60),
        minute: minutes % 60,
        second: 0,
      },
      props.hasSeconds,
    );
    if (!isTimeInRange(time, timeMin.value, timeMax.value)) {
      continue;
    }
    options.push({time, label: formatDisplayTime(time, props.hasSeconds)});
  }
  return options;
});

const hasTimeOptions = computed(() => props.timeOptionInterval !== undefined);

const selectedOptionTime = computed<ISOTimeString | undefined>(() => {
  const time = valueParts.value.time;
  if (!time) {
    return undefined;
  }
  const parsed = parseISOTime(time);
  return parsed ? formatISOTime(parsed, props.hasSeconds) : undefined;
});

const activeTimeIndex = computed(() => {
  if (highlightedTimeIndex.value > timeOptions.value.length - 1) {
    return timeOptions.value.length - 1;
  }
  return highlightedTimeIndex.value;
});

watch(() => timeOptions.value.length, count => {
  if (count === 0) isTimeOpen.value = false;
});
const {highlightFromHover} = useHighlightedOptionScroll({
  getIsOpen: () => isTimeOpen.value,
  getOptionId: timeOptionId,
  getListKey: () => timeOptions.value.length,
  highlightedIndex: activeTimeIndex,
  setHighlightedIndex: index => { highlightedTimeIndex.value = index; },
  listboxRef: timeListboxEl,
});

function timeOptionId(index: number): string {
  return `${timeListboxId}-option-${index}`;
}

function closestOptionIndex(time: ISOTimeString | undefined): number {
  if (timeOptions.value.length === 0) {
    return -1;
  }
  if (!time) {
    return 0;
  }
  let candidate = -1;
  for (let index = 0; index < timeOptions.value.length; index++) {
    if (timeOptions.value[index]!.time <= time) {
      candidate = index;
    } else {
      break;
    }
  }
  return candidate === -1 ? 0 : candidate;
}

function setHighlighted(index: number): void {
  highlightFromHover(index, () => { timeHighlightFollowsTyping = false; });
}

function showTimeOptions(fromPointer = false): void {
  const input = timeInputEl.value;
  if (
    !input ||
    !hasTimeOptions.value ||
    isEffectivelyDisabled.value ||
    isTimeOpen.value || cancelTimeOpening ||
    timeOptions.value.length === 0
  ) {
    return;
  }
  input.focus();
  const open = () => {
    cancelTimeOpening = undefined;
    if (input !== timeInputEl.value || activeElementFor(input) !== input ||
        isEffectivelyDisabled.value || !timeOptions.value.length) return;
    timeHighlightFollowsTyping = false;
    highlightedTimeIndex.value = closestOptionIndex(selectedOptionTime.value);
    isTimeOpen.value = true;
  };
  const view = input.ownerDocument.defaultView;
  // A wrapper click delegates through input.click(), which has detail 0.
  // Wait until the press has finished before starting the outside watcher.
  if (fromPointer && typeof view?.requestAnimationFrame === 'function') {
    const frame = view.requestAnimationFrame(open);
    cancelTimeOpening = () => {
      view.cancelAnimationFrame(frame);
      cancelTimeOpening = undefined;
    };
  } else {
    open();
  }
}

function handleTimeWrapperClick(event: MouseEvent): void {
  const previous = isForwardingTimePointerClick;
  isForwardingTimePointerClick = previous || event.detail > 0;
  try {
    forwardTimeWrapperClick(event);
  } finally {
    isForwardingTimePointerClick = previous;
  }
}

function handleTimeClick(event: MouseEvent): void {
  showTimeOptions(isForwardingTimePointerClick || event.detail > 0);
}

function handleTimeLayerToggle(next: boolean): void {
  isTimeOpen.value = next;
}

function commitTimeOption(time: ISOTimeString): void {
  if (
    isEffectivelyDisabled.value ||
    !isTimeInRange(time, timeMin.value, timeMax.value)
  ) {
    return;
  }
  typedTime.reset();
  if (time !== selectedOptionTime.value && valueParts.value.date) {
    const combined = combineDateTime(valueParts.value.date, time);
    if (combined) {
      fireChange(combined);
    }
  }
  isTimeOpen.value = false;
  timeInputEl.value?.focus();
}

function commitTypedTime(time: ISOTimeString | undefined | null): void {
  if (time == null || time === valueParts.value.time || !valueParts.value.date) {
    return;
  }
  const combined = combineDateTime(valueParts.value.date, time);
  if (combined) {
    fireChange(combined);
  }
}

function handleTimeInputChange(event: Event): void {
  if (isEffectivelyDisabled.value) return;
  const text = (event.target as HTMLInputElement).value;
  const committed = typedTime.handleChange(text);
  const time = isTimeOpen.value ? parseLocaleTime(text, locale.value, props.hasSeconds) : null;
  if (hasTimeOptions.value && isTimeOpen.value && time) {
    timeHighlightFollowsTyping = true;
    highlightedTimeIndex.value = closestOptionIndex(time);
  }
  commitTypedTime(committed);
}
function handleTimeFocus(): void {
  if (!isEffectivelyDisabled.value) isTimeFocused.value = true;
}
function commitTimeText(from: 'enter' | 'blur'): void {
  if (isEffectivelyDisabled.value) return;
  commitTypedTime(typedTime.commit(from));
}
function handleTimeBlur(event: FocusEvent): void {
  isTimeFocused.value = false;
  const next = isNode(event.relatedTarget) ? event.relatedTarget : null;
  if (!containsAlongFlatTree(timeSegmentEl.value, next) && !containsAlongFlatTree(timeListboxEl.value, next)) {
    cancelTimeOpening?.();
    const doc = timeInputEl.value?.ownerDocument;
    if (isTimeOpen.value && doc) noteOutsideDismissal(doc);
    isTimeOpen.value = false;
  }
  commitTimeText('blur');
}

function handleTimeKeyDown(event: KeyboardEvent): void {
  if (isImeKey(event) || isEffectivelyDisabled.value) {
    return;
  }
  if (hasTimeOptions.value) {
    if (event.key === 'Escape' && (isTimeOpen.value || cancelTimeOpening)) {
      event.preventDefault();
      cancelTimeOpening?.();
      isTimeOpen.value = false;
      return;
    }
    if (event.key === 'ArrowDown' && event.altKey) {
      event.preventDefault();
      showTimeOptions();
      return;
    }
    if (isTimeOpen.value && timeOptions.value.length > 0) {
      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          timeHighlightFollowsTyping = false;
          highlightedTimeIndex.value =
            activeTimeIndex.value < timeOptions.value.length - 1
              ? activeTimeIndex.value + 1
              : activeTimeIndex.value;
          return;
        case 'ArrowUp':
          event.preventDefault();
          timeHighlightFollowsTyping = false;
          highlightedTimeIndex.value =
            activeTimeIndex.value > 0
              ? activeTimeIndex.value - 1
              : activeTimeIndex.value;
          return;
        case 'Home':
          event.preventDefault();
          timeHighlightFollowsTyping = false;
          highlightedTimeIndex.value = 0;
          return;
        case 'End':
          event.preventDefault();
          timeHighlightFollowsTyping = false;
          highlightedTimeIndex.value = timeOptions.value.length - 1;
          return;
        case 'Enter': {
          event.preventDefault();
          const text = pendingTimeText.value;
          const typed = timeHighlightFollowsTyping && text !== null ? parseLocaleTime(text, locale.value, props.hasSeconds) : null;
          const option = timeOptions.value[activeTimeIndex.value];
          if (typed) commitTimeOption(typed);
          else if (option) commitTimeOption(option.time);
          return;
        }
        case 'Tab':
          isTimeOpen.value = false;
          return;
        default:
          break;
      }
    }
  }
  if (event.key === 'Enter') {
    commitTimeText('enter');
    return;
  }
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault();
    let currentTime = valueParts.value.time;
    if (!currentTime) {
      currentTime = getDefaultTime(props.hasSeconds);
    }
    const delta = event.key === 'ArrowUp' ? props.timeIncrement : -props.timeIncrement;
    const newTime = adjustTime(currentTime, delta, props.hasSeconds);
    if (isTimeInRange(newTime, timeMin.value, timeMax.value) && valueParts.value.date) {
      const combined = combineDateTime(valueParts.value.date, newTime);
      if (combined) {
        fireChange(combined);
        announce(formatLocaleTime(newTime, locale.value, resolvedHourFormat.value, props.hasSeconds));
      }
    }
  }
}

// ---- 清除 ----------------------------------------------------------------
function handleClear(event: MouseEvent): void {
  typedDateField.reset();
  typedTime.reset();
  fireChange(undefined);
  if (props.usesNativeDate) return;
  if (!event || event.detail === 0) {
    dateInputEl.value?.focus();
  } else {
    const view = dateInputEl.value?.ownerDocument.defaultView;
    const focus = () => dateInputEl.value?.focus({preventScroll: true});
    if (typeof view?.requestAnimationFrame === 'function') view.requestAnimationFrame(focus);
    else setTimeout(focus, 0);
  }
}

// ---- aria ----------------------------------------------------------------
const controlLabelledBy = computed(() => {
  const caller = inputAttrs.value.labelledBy;
  if (caller == null) {
    return undefined;
  }
  return [fieldLabelID, caller]
    .flatMap(value => value.split(/\s+/))
    .filter(Boolean)
    .filter((value, index, list) => list.indexOf(value) === index)
    .join(' ');
});


const ariaDescribedBy = computed(() => {
  const ids = [
    props.description ? descriptionID : null,
    !props.usesNativeDate && typedDateField.calendarDescription ? calendarDescriptionID : null,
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

const dateAriaInvalid = computed(
  () => dateFieldStatus.value?.type === 'error' || isDateInvalid.value,
);
const timeAriaInvalid = computed(
  () => props.status?.type === 'error' || hasTimeRejection.value,
);

// ---- 样式 ----------------------------------------------------------------
const rowTheme = computed(() =>
  themeProps('date-time-input', {
    size: props.size,
    status: shownStatus.value?.type ?? null,
    disabled: props.isDisabled ? 'disabled' : null,
  }),
);

const dateSegmentTheme = computed(() =>
  themeProps('date-time-input-date-segment', {
    size: props.size,
    status: dateFieldStatus.value?.type ?? null,
  }),
);

const timeSegmentTheme = computed(() =>
  themeProps('date-time-input-time-segment', {
    size: props.size,
    status: timeFieldStatus.value?.type ?? null,
  }),
);

const dateSegmentClasses = computed(() => [
  ...inputWrapperClasses({
    size: props.size,
    status: dateFieldStatus.value?.type ?? null,
    isTextField: true,
    isDisabled: isEffectivelyDisabled.value,
    hasStatusHoverShadow: !!dateFieldStatus.value && !isEffectivelyDisabled.value,
    hasStatusFocusWithin: !!dateFieldStatus.value,
    disabledFocusRing: isEffectivelyDisabled.value ? 'withinRing' : null,
  }),
  'astryx-date-time-input__date-wrapper',
]);

const timeSegmentClasses = computed(() => [
  ...inputWrapperClasses({
    size: props.size,
    status: timeFieldStatus.value?.type ?? null,
    isTextField: true,
    isDisabled: isEffectivelyDisabled.value,
    hasStatusHoverShadow: !!timeFieldStatus.value && !isEffectivelyDisabled.value,
    hasStatusFocusWithin: !!timeFieldStatus.value,
    disabledFocusRing: isEffectivelyDisabled.value ? 'withinRing' : null,
  }),
  'astryx-date-time-input__time-wrapper',
]);

const dateInputClasses = computed(() => [
  isEffectivelyDisabled.value ? 'astryx-date-time-input__input--disabled' : null,
  isDateInvalid.value ? 'astryx-date-time-input__input--invalid' : null,
]);

const timeInputClasses = computed(() => [
  isEffectivelyDisabled.value ? 'astryx-date-time-input__input--disabled' : null,
  hasTimeRejection.value ? 'astryx-date-time-input__input--invalid' : null,
]);

const toggleIconTheme = computed(() =>
  themeProps('date-time-input-toggle-icon', {
    state: isCalendarOpen.value ? 'expanded' : 'collapsed',
  }),
);

const clockIconTheme = computed(() =>
  themeProps('date-time-input-clock-icon'),
);

const controlStyle = computed<CSSProperties | undefined>(
  () => toStyle(props.controlXstyle, props.controlStyle),
);

const timeListboxTheme = themeProps('date-time-input-time-listbox');
const timeOptionTheme = themeProps('date-time-input-time-option');

// ---- Field ---------------------------------------------------------------
const timeFieldStatus = computed(() => isDateInvalid.value ? props.status : typedTime.fieldStatus.value);
const shownStatus = computed(() => isDateInvalid.value ? dateFieldStatus.value : timeFieldStatus.value);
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

defineExpose({
  el: computed(() => props.usesNativeDate ? nativeDateSegment.value?.el ?? null : dateInputEl.value),
});

onBeforeUnmount(() => {
  cancelTimeOpening?.();
});

</script>

<style>
@layer astryx-base {
  /* 官方 row */
  .astryx-date-time-input {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-2);
  }
  /* 官方 nativeRow */
  .astryx-date-time-input__row--native {
    min-width: 180px;
  }
  /* 官方 DateTimeInput.styles.iconButton */
  .astryx-date-time-input__icon-button {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    margin: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    border-radius: var(--radius-element);
    cursor: pointer;
  }
  .astryx-date-time-input__icon-button:is(:disabled, [aria-disabled='true']) { cursor: default; }
  /* 官方 DateTimeInput.styles.iconButtonDisabled */
  .astryx-date-time-input__icon-button--disabled {
    cursor: default;
  }
  /* 官方 icon */
  .astryx-date-time-input__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  /* 官方 DateTimeInput.styles.input */
  .astryx-date-time-input__input {
    display: block;
    flex: 1;
    min-width: 0;
    border-width: 0;
    border-style: none;
    padding: 0;
    font-family: var(--font-family-body);
    line-height: var(--text-body-leading);
    background-color: transparent;
    outline: none;
    font-size: var(--text-body-size);
    color: var(--color-text-primary);
  }
  .astryx-date-time-input__input::placeholder {
    color: var(--color-text-secondary);
  }
  @media (pointer: coarse) {
    @supports (-webkit-touch-callout: none) {
      .astryx-date-time-input__input { font-size: max(1rem, var(--text-body-size)); }
    }
  }
  .astryx-date-time-input__input--invalid { color: var(--color-text-secondary); }
  /* 官方 DateTimeInput.styles.inputDisabled */
  .astryx-date-time-input__input--disabled {
    cursor: default;
  }
  /* 官方 DateTimeInput.styles.inputInvalid */
  .astryx-date-time-input__input--invalid {
    color: var(--color-text-secondary);
  }
  /* 官方 dateWrapper */
  .astryx-date-time-input__date-wrapper {
    flex: 1;
    flex-basis: 196px;
    min-width: 0;
  }
  /* 官方 timeWrapper */
  .astryx-date-time-input__time-wrapper {
    flex: 1;
    flex-basis: 196px;
    min-width: 0;
  }
  /* 官方 timeListbox */
  .astryx-date-time-input__time-listbox {
    box-sizing: border-box;
    max-height: 300px;
    overflow-y: auto;
    padding: var(--spacing-1);
    min-width: anchor-size(width);
  }
  /* 官方 timeOption */
  .astryx-date-time-input__time-option {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    width: 100%;
    padding-block: var(--spacing-1-5);
    padding-inline: var(--spacing-2);
    border-radius: var(--radius-element);
    text-align: start;
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    color: var(--color-text-primary);
    background-color: transparent;
    cursor: pointer;
  }
  .astryx-date-time-input__time-option:is(:disabled, [aria-disabled='true']) { cursor: default; }
  /* 官方 timeOptionHighlighted */
  .astryx-date-time-input__time-option--highlighted {
    background-color: var(--color-overlay-hover);
  }
  /* 官方 timeOptionSelected */
  .astryx-date-time-input__time-option--selected {
    font-weight: var(--font-weight-medium);
  }
  /* 官方 timeOptionSizeStyles.sm */
  .astryx-date-time-input[data-size='sm'] .astryx-date-time-input__time-option {
    padding-block: var(--spacing-1);
    padding-inline: var(--spacing-2);
  }
  /* 官方 timeOptionSizeStyles.md */
  .astryx-date-time-input[data-size='md'] .astryx-date-time-input__time-option {
    padding-block: var(--spacing-1-5);
  }
  /* 官方 timeOptionSizeStyles.lg */
  .astryx-date-time-input[data-size='lg'] .astryx-date-time-input__time-option {
    padding-block: var(--spacing-2);
  }
  /* 官方 DateTimeInput.sizeStyles.sm */
  .astryx-date-time-input[data-size='sm'] .astryx-date-time-input__segment {
    height: var(--size-element-sm);
  }
  /* 官方 DateTimeInput.sizeStyles.md */
  .astryx-date-time-input[data-size='md'] .astryx-date-time-input__segment {
    height: var(--size-element-md);
  }
  /* 官方 DateTimeInput.sizeStyles.lg */
  .astryx-date-time-input[data-size='lg'] .astryx-date-time-input__segment {
    height: var(--size-element-lg);
  }
}
</style>
