<template>
  <Field v-bind="fieldBindings">
    <div
      ref="controlEl"
      v-bind="rowTheme"
      class="astryx-date-time-input__touch-row"
      :class="controlClassName"
      :style="controlStyle">
      <!-- Date segment（关闭态：与桌面段同壳的只读 combobox） -->
      <div
        v-bind="dateSegmentTheme"
        class="astryx-date-time-input__touch-date-wrapper"
        :class="dateSegmentClasses"
        @click="handleDateWrapperClick">
        <button
          type="button"
          class="astryx-date-time-input__icon-button"
          :class="
            isEffectivelyDisabled
              ? 'astryx-date-time-input__icon-button--disabled'
              : null
          "
          :aria-disabled="isEffectivelyDisabled || undefined"
          :aria-label="openCalendarLabel"
          tabindex="-1"
          @click="openSheet('date')">
          <Icon
            icon="calendar"
            size="sm"
            color="secondary"
            v-bind="dateToggleIconTheme" />
        </button>
        <input :dir="(controlAttrs.dir as string | undefined) ?? getLocaleDirection(locale)"
          v-bind="controlAttrs"
          ref="dateInputEl"
          :id="dateInputId"
          type="text"
          role="combobox"
          class="astryx-text__page-align astryx-date-time-input__touch-input"
          :value="dateDisplayValue"
          readonly
          inputmode="none"
          :placeholder="resolvedPlaceholder"
          :aria-labelledby="controlLabelledBy"
          :aria-disabled="isEffectivelyDisabled ? 'true' : undefined"
          :aria-describedby="ariaDescribedBy"
          :aria-required="isEffectivelyRequired ? 'true' : undefined"
          :aria-invalid="props.status?.type === 'error' ? 'true' : undefined"
          :aria-busy="isBusy || undefined"
          :aria-expanded="isSheetOpen && activePanel === 'date'"
          aria-haspopup="dialog"
          aria-autocomplete="none"
          autocomplete="off"
          @click="handleDateInputClick"
          @keydown="handleDateInputKeyDown"
          @focus="inputAttrs.onFocus?.($event)"
          @blur="inputAttrs.onBlur?.($event)" />
        <InputClearButton
          v-if="hasClear && currentValue !== undefined && !isEffectivelyDisabled"
          :label="clearLabel"
          :onClick="handleClear" />
        <Spinner v-if="isBusy" size="sm" aria-hidden="true" />
      </div>

      <!-- Time segment -->
      <div
        v-bind="timeSegmentTheme"
        class="astryx-date-time-input__touch-time-wrapper"
        :class="timeSegmentClasses"
        @click="handleTimeWrapperClick">
        <button
          type="button"
          class="astryx-date-time-input__icon-button"
          :class="
            isEffectivelyDisabled
              ? 'astryx-date-time-input__icon-button--disabled'
              : null
          "
          :aria-disabled="isEffectivelyDisabled || undefined"
          :aria-label="openTimePickerLabel"
          tabindex="-1"
          @click="openSheet('time')">
          <Icon
            icon="clock"
            size="sm"
            color="secondary"
            v-bind="clockIconTheme" />
        </button>
        <input :dir="getLocaleDirection(locale)"
          :id="timeInputId"
          type="text"
          role="combobox"
          class="astryx-text__page-align astryx-date-time-input__touch-input"
          :value="timeDisplayValue"
          readonly
          inputmode="none"
          :placeholder="timePlaceholder"
          :aria-label="resolvedTimeLabel"
          :aria-disabled="isEffectivelyDisabled ? 'true' : undefined"
          :aria-describedby="ariaDescribedBy"
          :aria-required="isEffectivelyRequired ? 'true' : undefined"
          :aria-invalid="props.status?.type === 'error' ? 'true' : undefined"
          :aria-busy="isBusy || undefined"
          :aria-expanded="isSheetOpen && activePanel === 'time'"
          aria-haspopup="dialog"
          aria-autocomplete="none"
          autocomplete="off"
          @click="openSheet('time')"
          @keydown="event => handleInputKeyDown(event, 'time')" />
      </div>
      <BottomSheet
      :is-open="isSheetOpen"
      :label="dialogLabel"
      height="hug"
      :padding="0"
      @open-change="handleSheetOpenChange">
      <div class="astryx-date-time-input__touch-sheet-body">
        <div v-if="today != null" class="astryx-date-time-input__touch-surface">
          <div ref="panelControlEl">
          <SegmentedControl
            :value="activePanel"
            :label="t('@astryx.dateTimeInput.pickerMode')"
            layout="fill"
            @change="handlePanelChange">
            <SegmentedControlItem
              value="date"
              :label="t('@astryx.dateTimeInput.dateTab')" />
            <SegmentedControlItem
              value="time"
              :label="t('@astryx.dateTimeInput.timeTab')" />
          </SegmentedControl>
          </div>

          <div class="astryx-date-time-input__touch-panel-stack">
            <!-- Date panel -->
            <div
              data-panel="date"
              :aria-hidden="activePanel !== 'date' ? 'true' : undefined"
              :inert="activePanel !== 'date' ? true : undefined"
              class="astryx-date-time-input__touch-panel"
              :class="
                activePanel !== 'date'
                  ? 'astryx-date-time-input__touch-panel--hidden'
                  : null
              ">
              <div class="astryx-date-time-input__touch-header">
                <button
                  type="button"
                  class="astryx-date-time-input__touch-title"
                  :aria-expanded="isWheelOpen"
                  :aria-label="chooseMonthYearLabel"
                  @click="isWheelOpen = !isWheelOpen">
                  <span class="astryx-date-time-input__touch-title-text">
                    {{ monthYearLabel }}
                  </span>
                  <Icon icon="chevronDown" size="sm" color="secondary" />
                </button>
                <span
                  :inert="isWheelOpen ? true : undefined"
                  class="astryx-date-time-input__touch-header-actions"
                  :class="
                    isWheelOpen
                      ? 'astryx-date-time-input__touch-header-actions--hidden'
                      : null
                  ">
                  <button
                    type="button"
                    class="astryx-date-time-input__touch-arrow"
                    :class="
                      !canStepBack
                        ? 'astryx-date-time-input__touch-arrow--unavailable'
                        : null
                    "
                    :aria-disabled="!canStepBack || undefined"
                    :aria-label="previousMonthLabel"
                    @click="stepMonth(-1)">
                    <span class="astryx-date-time-input__touch-arrow-icon">
                      <Icon icon="chevronLeft" size="sm" color="inherit" />
                    </span>
                  </button>
                  <button
                    type="button"
                    class="astryx-date-time-input__touch-arrow"
                    :class="
                      !canStepForward
                        ? 'astryx-date-time-input__touch-arrow--unavailable'
                        : null
                    "
                    :aria-disabled="!canStepForward || undefined"
                    :aria-label="nextMonthLabel"
                    @click="stepMonth(1)">
                    <span class="astryx-date-time-input__touch-arrow-icon">
                      <Icon icon="chevronRight" size="sm" color="inherit" />
                    </span>
                  </button>
                  <Button
                    variant="ghost"
                    size="sm"
                    class="astryx-date-time-input__touch-reset-button"
                    :label="resetPickingLabel"
                    @click="handleReset" />
                </span>
              </div>

              <div class="astryx-date-time-input__touch-date-surface-stack">
                <div
                  data-date-surface="calendar"
                  :aria-hidden="isWheelOpen ? 'true' : undefined"
                  :inert="isWheelOpen ? true : undefined"
                  class="astryx-date-time-input__touch-date-surface"
                  :class="
                    isWheelOpen
                      ? 'astryx-date-time-input__touch-date-surface--hidden'
                      : null
                  ">
                  <div
                    aria-hidden="true"
                    class="astryx-date-time-input__touch-weekdays">
                    <div
                      v-for="weekday in weekdayHeaders"
                      :key="weekday.dayOfWeek"
                      class="astryx-date-time-input__touch-weekday">
                      {{ weekday.name }}
                    </div>
                  </div>
                  <MonthScroller
                    :key="`${resolvedCalendar}:${minMonthIndex}:${maxMonthIndex}`"
                    ref="scrollerEl"
                    :month-model="monthModel"
                    :labels="monthLabelModel"
                    :min-month-index="minMonthIndex"
                    :max-month-index="maxMonthIndex"
                    :initial-month-index="monthIndex"
                    :selected-date="selectedDate"
                    :today="today"
                    :is-date-disabled="isDateDisabled"
                    :week-starts-on="resolvedWeekStart"
                    :onSelect="handleDateSelect"
                    :onVisibleMonthChange="handleVisibleMonthChange" />
                  <div class="astryx-date-time-input__touch-footer">
                    <Button
                      variant="primary"
                      size="md"
                      width="100%"
                      :label="saveDatePickingLabel"
                      :is-disabled="selectedDate == null"
                      @click="handleSaveDate" />
                  </div>
                </div>

                <div
                  data-date-surface="wheels"
                  :aria-hidden="!isWheelOpen ? 'true' : undefined"
                  :inert="!isWheelOpen ? true : undefined"
                  class="astryx-date-time-input__touch-date-surface"
                  :class="
                    !isWheelOpen
                      ? 'astryx-date-time-input__touch-date-surface--hidden'
                      : null
                  ">
                  <div
                    aria-hidden="true"
                    class="astryx-date-time-input__touch-wheel-spacer" />
                  <MonthYearWheels
                    :month-model="monthModel"
                    :labels="monthLabelModel"
                    :month-index="monthIndex"
                    :kept-day="keptDay"
                    :min-month-index="minMonthIndex"
                    :max-month-index="maxMonthIndex"
                    :onChange="handleWheelChange"
                    :month-label="monthWheelLabel"
                    :year-label="yearWheelLabel"
                    :is-active="activePanel === 'date' && isWheelOpen" />
                  <div class="astryx-date-time-input__touch-footer">
                    <Button
                      variant="secondary"
                      size="md"
                      width="100%"
                      :label="doneChoosingMonthLabel"
                      @click="isWheelOpen = false" />
                  </div>
                </div>
              </div>
            </div>

            <!-- Time panel -->
            <div
              data-panel="time"
              role="group"
              :aria-label="resolvedTimeLabel"
              :aria-hidden="activePanel !== 'time' ? 'true' : undefined"
              :inert="activePanel !== 'time' ? true : undefined"
              class="astryx-date-time-input__touch-panel"
              :class="
                activePanel !== 'time'
                  ? 'astryx-date-time-input__touch-panel--hidden'
                  : null
              ">
              <div class="astryx-date-time-input__touch-time-wheels">
                <TimeWheels
                  :time="parsedWheelTime"
                  :hour-format="resolvedHourFormat"
                  :has-seconds="props.hasSeconds"
                  :min="timeBounds.min"
                  :max="timeBounds.max"
                  :is-active="activePanel === 'time'"
                  :onCommit="commitWheelTime" />
              </div>
              <div class="astryx-date-time-input__touch-footer">
                <Button
                  variant="primary"
                  size="md"
                  width="100%"
                  :label="savePickingLabel"
                  @click="isSheetOpen = false" />
              </div>
            </div>
          </div>
        </div>
      </div>
      </BottomSheet>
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
import {getLocaleDirection} from '../../i18n';
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DateTimeInput/TouchDateTimeField.tsx（1498 行）

/**
 * @file TouchDateTimeField.vue
 * @input DateTimeInputProps 全集
 * @output DateTimeInput 的触摸表面：与桌面同壳的关闭态（两个只读 combobox 段）+
 *   BottomSheet（hug）里的 SegmentedControl（Date/Time 两个面板）：日期面板 =
 *   周名行、月份滚动器和年月轮盘；时间面板复用 TimeInput 的时间轮盘。
 * @position DateTimeInput 的三个表面之一；`presentation="bottom-sheet"` 或粗指针
 *   下的 `adaptive-bottom-sheet` 时由 DateTimeInput.vue 选择。
 */

import {computed, onBeforeUnmount, ref, useId, watch} from 'vue';
import {clampTime, themeProps, toStyle} from '../../utils';
import {Tooltip} from '../Tooltip';
import {Button} from '../Button';
import {Icon} from '../Icon';
import {Spinner} from '../Spinner';
import {BottomSheet} from '../BottomSheet';
import {TimeWheels} from '../TimeInput';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '../SegmentedControl';
import type {DayOfWeek} from '../Calendar';
import {
  MonthScroller,
  MonthYearWheels,
  DEFAULT_MONTH_REACH,
  clampIndex,
  createMonthModel,
  dateInMonth,
  monthLabels,
} from '../DateInput';
import {TOUCH_QUERY, useBusyAnnouncement, useMediaQuery} from '../../composables';
import {
  calendarDayOfMonth,
  formatCalendarMonthLabel,
  type CalendarSystem,
} from '../../i18n/calendarSystem';
import {
  plainDateFromISO,
  plainDateIsEqual,
  plainDateToISO,
  plainDateWeekdayNames,
} from '../../i18n/plainDate';
import {
  Field,
  InputClearButton,
  inputWrapperClasses,
  useResolvedRequired,
  type FieldProps,
} from '../Field';
import {
  registerEnglishFallback,
  resolveShownCalendar,
  useCalendarSystem,
  useComponentTranslator,
  useLocale,
} from '../../i18n';
import {formatCalendarDateText} from '../../i18n/calendarDateParser';
import english from '../../i18n/generated-english/DateTimeInput/TouchDateTimeField.generated';
import {
  type ISODateString,
  type ISOTimeString,
  combineDateTime,
  formatISOTime,
  formatLocaleTime,
  getDefaultTime,
  parseISOTime,
  resolveHourFormat,
  splitDateTime,
  useCalendarConstraints,
  useToday,
  plainDateToday,
} from './DateTimeInput.dateUtils';
import {useDateTimeInputValue} from './useDateTimeInputValue';
import {joinAriaIDs} from '../../utils/inputAria';
import {useDateTimeInputAttrs} from './useDateTimeInputAttrs';
import type {DateTimeInputProps} from './DateTimeInput.types';

registerEnglishFallback(english);

defineOptions({name: 'AstryxTouchDateTimeField', inheritAttrs: false});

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
  calendar: 'gregory',
  timePlaceholder: undefined,
  timeLabel: undefined,
  size: 'md',
  entryErrorBehavior: 'complete',
  numberOfMonths: 1,
  weekStartsOn: 0,
  nativePicker: undefined,
  presentation: undefined,
});


const t = useComponentTranslator();
const locale = useLocale();

const {container, inputAttrs} = useDateTimeInputAttrs(props);
const controlAttrs = computed(() => inputAttrs.value.rest);

// ---- ids / i18n -------------------------------------------------------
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

const openCalendarLabel = computed(() => t('@astryx.dateInput.openCalendar'));
const dialogLabel = computed(() => t('@astryx.dateTimeInput.dialogLabel'));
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
const previousMonthLabel = computed(() => t('@astryx.calendar.previousMonth'));
const nextMonthLabel = computed(() => t('@astryx.calendar.nextMonth'));
const resetPickingLabel = computed(() => t('@astryx.dateInput.resetPicking'));
const saveDatePickingLabel = computed(() =>
  t('@astryx.dateTimeInput.saveDatePicking'),
);
const savePickingLabel = computed(() => t('@astryx.dateInput.savePicking'));
const doneChoosingMonthLabel = computed(() =>
  t('@astryx.dateInput.doneChoosingMonth'),
);
const monthWheelLabel = computed(() => t('@astryx.dateInput.monthWheel'));
const yearWheelLabel = computed(() => t('@astryx.dateInput.yearWheel'));

// ---- 值 ----------------------------------------------------------------
const {currentValue, isBusy, fireChange} = useDateTimeInputValue();
const dateInputEl = ref<HTMLInputElement | null>(null);
const panelControlEl = ref<HTMLElement | null>(null);
useBusyAnnouncement(() => isBusy.value, () => t('@astryx.spinner.loading'), dateInputEl);
let cancelFocus: (() => void) | undefined;
function scheduleFocus(owner: HTMLElement | null, getTarget: () => HTMLElement | null): void {
  cancelFocus?.();
  const view = owner?.ownerDocument.defaultView;
  if (!view) return;
  const timer = view.setTimeout(() => {
    cancelFocus = undefined;
    getTarget()?.focus({preventScroll: true});
  }, 0);
  cancelFocus = () => view.clearTimeout(timer);
}
onBeforeUnmount(() => cancelFocus?.());
const valueParts = computed(() => splitDateTime(currentValue.value));

const isEffectivelyRequired = useResolvedRequired({
  isRequired: () => props.isRequired,
  isOptional: () => props.isOptional,
});

const isEffectivelyDisabled = computed(
  () => props.isDisabled || props.isLoading,
);

const minParts = computed(() => splitDateTime(props.min));
const maxParts = computed(() => splitDateTime(props.max));
const providerCalendar = useCalendarSystem(undefined, 'DateTimeInput');
const resolvedCalendar = computed<CalendarSystem>(() =>
  resolveShownCalendar(
    (props.calendar as CalendarSystem | undefined) ??
      providerCalendar.value ??
      'gregory',
    'DateTimeInput',
  ),
);
const calendarMin = computed(() => minParts.value.date);
const calendarMax = computed(() => maxParts.value.date);
const {isDateDisabled} = useCalendarConstraints(() => ({
  min: calendarMin.value,
  max: calendarMax.value,
  dateConstraints: props.dateConstraints,
}));

const resolvedWeekStart = computed<DayOfWeek>(() => {
  const value = props.weekStartsOn;
  if (typeof value === 'number') return value as DayOfWeek;
  const names = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const index = names.indexOf(value.toLowerCase());
  return (index === -1 ? 0 : index) as DayOfWeek;
});

const resolvedHourFormat = computed(() =>
  resolveHourFormat(locale.value, props.hourFormat),
);

const dateDisplayValue = computed(() => {
  const date = selectedDate.value;
  return date
    ? formatCalendarDateText(
        date,
        'date_long',
        locale.value,
        resolvedCalendar.value,
      )
    : '';
});

const timeDisplayValue = computed(() => {
  const time = displayTime.value;
  return time == null ? '' : formatLocaleTime(time, locale.value, resolvedHourFormat.value, props.hasSeconds);
});

// ---- 状态 --------------------------------------------------------------
const showsDisabledMessage = computed(() => props.isDisabled && !!props.disabledMessage);

const ariaDescribedBy = computed(() => {
  const ids = [
    props.description ? descriptionID : null,
    props.status?.message ? statusMessageID : null,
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

const controlLabelledBy = computed(() =>
  inputAttrs.value.labelledBy != null ? joinAriaIDs(fieldLabelID, inputAttrs.value.labelledBy) : undefined,
);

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
  status: props.status
    ? {
        type: props.status.type,
        message: props.status.message,
        messageID: props.status.message ? statusMessageID : undefined,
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

// ---- 变更 --------------------------------------------------------------


function handleDateSelect(date: ISODateString): void {
  const time = clampTimeForDate(date, timeForWheels.value);
  nativeTimeDraft.value = time;
  const combined = combineDateTime(date, time);
  if (combined && combined !== currentValue.value) fireChange(combined);
}

function handleClear(event?: MouseEvent): void {
  event?.stopPropagation();
  nativeTimeDraft.value = undefined;
  fireChange(undefined);
  isSheetOpen.value = false;
  scheduleFocus(dateInputEl.value, () => dateInputEl.value);
}

// ---- sheet / panel 状态 ------------------------------------------------
const isSheetOpen = ref(false);
const isWheelOpen = ref(false);
const activePanel = ref<'date' | 'time'>('date');
const today = useToday();

function openSheet(panel: 'date' | 'time'): void {
  if (isEffectivelyDisabled.value) return;
  isWheelOpen.value = false;
  activePanel.value = panel;
  isSheetOpen.value = true;
}

function handlePanelChange(next: string): void {
  activePanel.value = next === 'time' ? 'time' : 'date';
  isWheelOpen.value = false;
}

function handleSheetOpenChange(open: boolean): void {
  isSheetOpen.value = open;
  if (!open) {
    isWheelOpen.value = false;
    if (!valueParts.value.date) nativeTimeDraft.value = undefined;
  }
}

watch(isEffectivelyDisabled, disabled => {
  if (disabled && isSheetOpen.value) handleSheetOpenChange(false);
});

function handleInputKeyDown(
  event: KeyboardEvent,
  panel: 'date' | 'time',
): void {
  if (event.isComposing || event.keyCode === 229) return;
  if (
    event.key === 'ArrowDown' ||
    event.key === 'Enter' ||
    event.key === ' ' ||
    event.key === 'Spacebar'
  ) {
    event.preventDefault();
    openSheet(panel);
  }
}

function handleDateWrapperClick(event: MouseEvent): void {
  if (event.target === event.currentTarget) openSheet('date');
}
function handleDateInputClick(event: MouseEvent): void {
  if (isEffectivelyDisabled.value) return;
  openSheet('date');
  inputAttrs.value.onClick?.(event);
}
function handleDateInputKeyDown(event: KeyboardEvent): void {
  handleInputKeyDown(event, 'date');
  inputAttrs.value.onKeyDown?.(event);
}
function handleTimeWrapperClick(event: MouseEvent): void {
  if (event.target === event.currentTarget) openSheet('time');
}

// ---- 月/年 -------------------------------------------------------------
const scrollerEl = ref<InstanceType<typeof MonthScroller> | null>(null);
const isTouch = useMediaQuery(TOUCH_QUERY, false);
const monthModel = computed(() => createMonthModel(resolvedCalendar.value));
const monthLabelModel = computed(() => monthLabels(monthModel.value, locale.value));
function parseValidISODate(date: ISODateString | undefined) {
  if (date == null || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  try {
    return plainDateFromISO(date);
  } catch {
    return null;
  }
}

const selectedDate = computed(() => parseValidISODate(valueParts.value.date));
const minDate = computed(() => parseValidISODate(calendarMin.value));
const maxDate = computed(() => parseValidISODate(calendarMax.value));
const anchoredMonthIndex = ref<number | null>(null);
const chosenMonthIndex = ref<number | null>(null);
watch([monthModel, today, selectedDate], ([model, now, selected], previous) => {
  if (model !== previous?.[0]) {
    anchoredMonthIndex.value = null;
    chosenMonthIndex.value = null;
  }
  const openingDate = selected ?? now;
  if (anchoredMonthIndex.value == null && openingDate != null) {
    anchoredMonthIndex.value = model.indexOf(openingDate);
  }
}, {immediate: true, flush: 'sync'});

const anchorMonthIndex = computed(() =>
  anchoredMonthIndex.value ?? monthModel.value.indexOf({year: 1970, month: 1, day: 1}),
);
const minMonthIndex = computed(() => minDate.value
  ? monthModel.value.indexOf(minDate.value)
  : anchorMonthIndex.value - DEFAULT_MONTH_REACH);
const maxMonthIndex = computed(() => maxDate.value
  ? monthModel.value.indexOf(maxDate.value)
  : anchorMonthIndex.value + DEFAULT_MONTH_REACH);
const monthIndex = computed(() => clampIndex(
  chosenMonthIndex.value ?? anchorMonthIndex.value,
  minMonthIndex.value,
  maxMonthIndex.value,
));
watch([minMonthIndex, maxMonthIndex], () => {
  if (chosenMonthIndex.value != null) chosenMonthIndex.value = monthIndex.value;
});

const keptDay = computed(() => selectedDate.value
  ? calendarDayOfMonth(resolvedCalendar.value, selectedDate.value)
  : 1);
const monthYearLabel = computed(() => formatCalendarMonthLabel(
  resolvedCalendar.value,
  monthModel.value.monthAt(monthIndex.value),
  locale.value,
  keptDay.value,
));
const chooseMonthYearLabel = computed(() =>
  t('@astryx.dateInput.chooseMonthYear', {monthYear: monthYearLabel.value}),
);
const canStepBack = computed(() => monthIndex.value > minMonthIndex.value);
const canStepForward = computed(() => monthIndex.value < maxMonthIndex.value);

function stepMonth(delta: number): void {
  const next = clampIndex(monthIndex.value + delta, minMonthIndex.value, maxMonthIndex.value);
  if (next === monthIndex.value) return;
  chosenMonthIndex.value = next;
  scrollerEl.value?.scrollToMonth(next, 'smooth');
}

function handleVisibleMonthChange(next: number): void {
  if (activePanel.value === 'date' && !isWheelOpen.value) chosenMonthIndex.value = next;
}

function handleWheelChange(next: number): void {
  chosenMonthIndex.value = next;
  scrollerEl.value?.scrollToMonth(next, 'auto');
  const date = selectedDate.value;
  if (!isTouch.value || date == null) return;
  const moved = dateInMonth(monthModel.value, date, next, minDate.value, maxDate.value);
  if (!plainDateIsEqual(moved, date) && !isDateDisabled(moved)) {
    handleDateSelect(plainDateToISO(moved));
  }
}

watch([activePanel, isWheelOpen], ([panel, wheelsOpen]) => {
  if (panel === 'date' && !wheelsOpen) scrollerEl.value?.scrollToMonth(monthIndex.value, 'auto');
}, {flush: 'post'});

function handleReset(): void {
  fireChange(undefined);
  nativeTimeDraft.value = undefined;
  const current = monthModel.value.indexOf(plainDateToday());
  if (current < minMonthIndex.value || current > maxMonthIndex.value) return;
  chosenMonthIndex.value = current;
  scrollerEl.value?.scrollToMonth(current, 'smooth');
}

// ---- 时间 --------------------------------------------------------------
const normalizedValueTime = computed(() => {
  const time = valueParts.value.time;
  const parsed = time == null ? null : parseISOTime(time);
  return parsed == null ? undefined : formatISOTime(parsed, props.hasSeconds);
});
const nativeTimeDraft = ref(normalizedValueTime.value);
const displayTime = computed(() => normalizedValueTime.value ?? nativeTimeDraft.value);
const fallbackTime = computed(() => getDefaultTime(props.hasSeconds));
const timeForWheels = computed(() => displayTime.value ?? fallbackTime.value);
const parsedWheelTime = computed(() =>
  parseISOTime(timeForWheels.value) ?? {hour: 0, minute: 0, second: 0},
);

watch([normalizedValueTime, currentValue], ([time, value]) => {
  if (time !== undefined || value === undefined) nativeTimeDraft.value = time;
});

function timeBoundsForDate(date: ISODateString | undefined) {
  return {
    min: date != null && date === minParts.value.date ? minParts.value.time : undefined,
    max: date != null && date === maxParts.value.date ? maxParts.value.time : undefined,
  };
}

const timeBounds = computed(() => timeBoundsForDate(valueParts.value.date));

function clampTimeForDate(date: ISODateString | undefined, time: ISOTimeString): ISOTimeString {
  const {min, max} = timeBoundsForDate(date);
  return clampTime(time, min, max, props.hasSeconds);
}

function commitWheelTime(time: {hour: number; minute: number; second: number}): void {
  const date = valueParts.value.date;
  const next = clampTimeForDate(date, formatISOTime(time, props.hasSeconds));
  nativeTimeDraft.value = next;
  if (date != null) {
    const combined = combineDateTime(date, next);
    if (combined && combined !== currentValue.value) fireChange(combined);
  }
}

function handleSaveDate(): void {
  isWheelOpen.value = false;
  activePanel.value = 'time';
  scheduleFocus(panelControlEl.value, () => isSheetOpen.value && activePanel.value === 'time'
    ? panelControlEl.value?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]') ?? null
    : null);
}

// ---- 样式 --------------------------------------------------------------
const rowTheme = computed(() =>
  themeProps('date-time-input', {
    size: props.size,
    status: props.status?.type ?? null,
    disabled: props.isDisabled ? 'disabled' : null,
  }),
);

const dateSegmentTheme = computed(() =>
  themeProps('date-time-input-date-segment', {
    size: props.size,
    status: props.status?.type ?? null,
  }),
);

const timeSegmentTheme = computed(() =>
  themeProps('date-time-input-time-segment', {
    size: props.size,
    status: props.status?.type ?? null,
  }),
);

const dateSegmentClasses = computed(() => [
  ...inputWrapperClasses({
    size: props.size,
    status: props.status?.type ?? null,
    isTextField: true,
    isDisabled: isEffectivelyDisabled.value,
    hasStatusHoverShadow: !!props.status && !isEffectivelyDisabled.value,
    hasStatusFocusWithin: !!props.status,
    disabledFocusRing: isEffectivelyDisabled.value ? 'withinRing' : null,
  }),
]);

const timeSegmentClasses = computed(() => [
  ...inputWrapperClasses({
    size: props.size,
    status: props.status?.type ?? null,
    isTextField: true,
    isDisabled: isEffectivelyDisabled.value,
    hasStatusHoverShadow: !!props.status && !isEffectivelyDisabled.value,
    hasStatusFocusWithin: !!props.status,
    disabledFocusRing: isEffectivelyDisabled.value ? 'withinRing' : null,
  }),
]);

const dateToggleIconTheme = computed(() =>
  themeProps('date-time-input-toggle-icon', {
    state: isSheetOpen.value ? 'expanded' : 'collapsed',
  }),
);
const clockIconTheme = computed(() =>
  themeProps('date-time-input-clock-icon'),
);

const controlStyle = computed(() => toStyle(props.controlXstyle, props.controlStyle));

const weekdayHeaders = computed(() => {
  const names = plainDateWeekdayNames(locale.value) ?? plainDateWeekdayNames('en-US') ?? [];
  const start = resolvedWeekStart.value;
  return Array.from({length: 7}, (_, index) => {
    const dayOfWeek = ((start + index) % 7) as DayOfWeek;
    return {dayOfWeek, name: names[dayOfWeek]};
  });
});



defineExpose({dateInputId, timeInputId, el: dateInputEl});
</script>

<style>
@layer astryx-base {
  /* 官方 TouchDateTimeField.tsx touchRow */
  .astryx-date-time-input__touch-row {
    display: flex;
    flex-wrap: wrap;
    width: 100%;
    min-width: 0;
    gap: var(--spacing-2);
  }

  /* 官方 TouchDateTimeField.tsx touchDateWrapper */
  .astryx-date-time-input__touch-date-wrapper {
    flex: 1;
    flex-basis: 196px;
    min-width: 0;
  }

  /* 官方 TouchDateTimeField.tsx touchTimeWrapper */
  .astryx-date-time-input__touch-time-wrapper {
    flex: 1;
    flex-basis: 196px;
    min-width: 0;
  }

  /* 官方 TouchDateTimeField.tsx styles.input */
  .astryx-date-time-input__touch-input {
    display: block;
    flex: 1;
    min-width: 0;
    border-width: 0;
    border-style: none;
    padding: 0;
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    color: var(--color-text-primary);
    background-color: transparent;
    outline: none;
  }

  @media (pointer: coarse) {
    @supports (-webkit-touch-callout: none) {
      .astryx-date-time-input__touch-input {
        font-size: max(1rem, var(--text-body-size));
      }
    }
  }

  .astryx-date-time-input__touch-input::placeholder {
    color: var(--color-text-secondary);
  }

  /* 官方 TouchDateTimeField.tsx styles.inputDisabled */
  .astryx-date-time-input__touch-input--disabled {
    cursor: default;
  }

  /* 官方 TouchDateTimeField.tsx touchInput */
  .astryx-date-time-input__touch-input {
    caret-color: transparent;
    cursor: pointer;
    user-select: none;
  }

  .astryx-date-time-input__touch-input[aria-disabled='true'] {
    cursor: default;
  }

  /* 官方 TouchDateTimeField.tsx touchSheetBody */
  .astryx-date-time-input__touch-sheet-body {
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    padding-inline: var(--spacing-4);
    padding-top: 0;
    padding-bottom: var(--spacing-4);
  }

  /* 官方 TouchDateTimeField.tsx touchSurface */
  .astryx-date-time-input__touch-surface {
    display: flex;
    flex-direction: column;
    width: 100%;
    min-width: 0;
    gap: var(--spacing-3);
  }

  /* 官方 TouchDateTimeField.tsx touchPanelStack */
  .astryx-date-time-input__touch-panel-stack {
    display: grid;
    width: 100%;
    min-width: 0;
  }

  /* 官方 TouchDateTimeField.tsx touchPanel */
  .astryx-date-time-input__touch-panel {
    grid-area: 1 / 1;
    display: flex;
    width: 100%;
    min-width: 0;
    flex-direction: column;
    gap: var(--spacing-2);
  }

  /* 官方 TouchDateTimeField.tsx touchPanelHidden */
  .astryx-date-time-input__touch-panel--hidden {
    visibility: hidden;
    opacity: 0;
    pointer-events: none;
  }

  /* 官方 TouchDateTimeField.tsx touchHeader */
  .astryx-date-time-input__touch-header {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    height: var(--size-element-lg);
  }

  /* 官方 TouchDateTimeField.tsx touchTitle */
  .astryx-date-time-input__touch-title {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    min-width: 0;
    padding-inline: var(--spacing-2);
    border-width: 0;
    border-style: none;
    border-radius: var(--radius-element);
    background-color: transparent;
    color: var(--color-text-primary);
    font-family: var(--font-family-body);
    font-size: var(--text-large-size);
    line-height: var(--text-large-leading);
    font-weight: var(--font-weight-semibold);
    cursor: pointer;
  }

  .astryx-date-time-input__touch-title:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* 官方 TouchDateTimeField.tsx touchTitleText */
  .astryx-date-time-input__touch-title-text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* 官方 TouchDateTimeField.tsx touchHeaderActions */
  .astryx-date-time-input__touch-header-actions {
    display: flex;
    align-items: center;
    gap: var(--spacing-0-5);
    margin-inline-start: auto;
  }

  /* 官方 TouchDateTimeField.tsx touchHeaderActionsHidden */
  .astryx-date-time-input__touch-header-actions--hidden {
    visibility: hidden;
    opacity: 0;
    pointer-events: none;
  }

  /* 官方 TouchDateTimeField.tsx touchArrow */
  .astryx-date-time-input__touch-arrow {
    min-height: 44px;
    min-width: 44px;
  }

  /* 官方 TouchDateTimeField.tsx touchArrowUnavailable */
  .astryx-date-time-input__touch-arrow--unavailable {
    visibility: hidden;
  }

  /* 官方 TouchDateTimeField.tsx touchArrowIcon */
  .astryx-date-time-input__touch-arrow-icon {
    display: inline-flex;
  }

  /* 官方 rtlStyles.mirror：方向箭头在 [dir=rtl] 下水平镜像（独立 span，与官方一致） */
  .astryx-date-time-input__touch-arrow-icon:is([dir='rtl'] *) {
    transform: scaleX(-1);
  }

  /* 官方 TouchDateTimeField.tsx touchResetButton */
  .astryx-date-time-input__touch-reset-button {
    min-height: 44px;
  }

  /* 官方 TouchDateTimeField.tsx touchDateSurfaceStack */
  .astryx-date-time-input__touch-date-surface-stack {
    display: grid;
    width: 100%;
    min-width: 0;
  }

  /* 官方 TouchDateTimeField.tsx touchDateSurface */
  .astryx-date-time-input__touch-date-surface {
    grid-area: 1 / 1;
    display: flex;
    width: 100%;
    min-width: 0;
    flex-direction: column;
    gap: var(--spacing-2);
  }

  /* 官方 TouchDateTimeField.tsx touchDateSurfaceHidden */
  .astryx-date-time-input__touch-date-surface--hidden {
    visibility: hidden;
    opacity: 0;
    pointer-events: none;
  }

  /* 官方 TouchDateTimeField.tsx touchWeekdays */
  .astryx-date-time-input__touch-weekdays {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    height: var(--size-element-sm);
    align-items: center;
  }

  /* 官方 TouchDateTimeField.tsx touchWeekday */
  .astryx-date-time-input__touch-weekday {
    text-align: center;
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-weight: var(--font-weight-normal);
    color: var(--color-text-secondary);
  }

  /* 官方 TouchDateTimeField.tsx touchWheelSpacer */
  .astryx-date-time-input__touch-wheel-spacer {
    height: var(--size-element-sm);
  }

  /* 官方 TouchDateTimeField.tsx touchTimeWheels */
  .astryx-date-time-input__touch-time-wheels {
    display: flex;
    width: 100%;
    min-width: 0;
    height: calc(6 * 44px);
    gap: var(--spacing-2);
  }

  /* 官方 TouchDateTimeField.tsx touchFooter */
  .astryx-date-time-input__touch-footer {
    display: flex;
    margin-top: auto;
    padding-top: var(--spacing-1);
  }
}
</style>
