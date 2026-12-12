<template>
  <DateInputSurface
    :has-field-box="hasFieldBox"
    :field-props="fieldProps"
    :container-class-name="containerClassName"
    :container-style="containerStyle">
    <div
      ref="fieldEl"
      :class="wrapperClass"
      :data-size="size"
      :data-status="fieldStatus?.type ?? undefined"
      :data-disabled="isDisabled ? 'disabled' : undefined"
      :style="controlStyle"
      v-bind="inputGroup ? inputGroupItemProps : undefined">
      <VisuallyHidden v-if="inputGroup" :id="inputLabelID">{{ label }}</VisuallyHidden>
      <button
        type="button"
        :aria-disabled="isEffectivelyDisabled || undefined"
        :aria-label="strings.openCalendar"
        tabindex="-1"
        :class="toggleClass"
        @click="openSheet">
        <Icon
          icon="calendar"
          size="sm"
          color="secondary"
          v-bind="toggleIconTheme" />
      </button>
      <input class="astryx-text__page-align" :dir="(inputAttrs.dir as string | undefined) ?? getLocaleDirection(locale)"
        ref="inputEl"
        v-bind="inputAttrs"
        :id="id"
        type="text"
        role="combobox"
        :value="displayValue"
        readonly
        inputmode="none"
        :placeholder="resolvedPlaceholder"
        :aria-disabled="isEffectivelyDisabled ? 'true' : undefined"
        :aria-labelledby="inputLabelledBy"
        :aria-describedby="resolvedDescribedBy"
        :aria-required="isEffectivelyRequired ? 'true' : undefined"
        :aria-invalid="fieldStatus?.type === 'error' ? 'true' : undefined"
        :aria-busy="isBusy || undefined"
        :aria-expanded="isSheetOpen"
        aria-haspopup="dialog"
        aria-autocomplete="none"
        autocomplete="off"
        :class="inputClass"
        @click="handleInputClick"
        @keydown="handleInputKeyDown" />
      <DateInputClearButton
        v-if="showClear"
        :label="clearLabel"
        :onClick="handleClear" />
      <Spinner v-if="isBusy" size="sm" aria-hidden="true" />
      <DateInputStatusIcon
        :status="fieldStatus"
        :status-variant="statusVariant"
        :is-in-group="inputGroup != null"
        :tooltip-id="statusTooltipId" />
      <Tooltip
        v-if="showsDisabledMessage"
        :id="disabledMessageTooltipId"
        :anchor="fieldEl"
        :content="disabledMessage"
        placement="above"
        :focus-trigger="'always'" />
      <BottomSheet
        :is-open="isSheetOpen"
        :label="strings.dialogLabel"
        height="hug"
        :padding="0"
        @open-change="handleSheetOpenChange">
        <div ref="sheetBodyEl" class="astryx-date-input__touch-sheet-body">
          <div v-if="today != null" class="astryx-date-input__touch-surface">
            <div class="astryx-date-input__touch-header">
              <button
                ref="monthYearButtonEl"
                type="button"
                :aria-expanded="isWheelOpen"
                :aria-label="strings.chooseMonthYear(monthYearLabel)"
                data-title="month-year"
                class="astryx-date-input__touch-title"
                @click="toggleWheels">
                <span class="astryx-date-input__touch-title-text">{{ monthYearLabel }}</span>
                <Icon
                  icon="chevronDown"
                  size="sm"
                  color="secondary"
                  class="astryx-date-input__touch-title-chevron"
                  :class="
                    isWheelOpen
                      ? 'astryx-date-input__touch-title-chevron--open'
                      : null
                  " />
              </button>
              <span
                data-arrows="months"
                :inert="isWheelOpen ? true : undefined"
                class="astryx-date-input__touch-month-arrows"
                :class="
                  isWheelOpen
                    ? 'astryx-date-input__touch-month-arrows--hidden'
                    : null
                ">
                <button
                  type="button"
                  :aria-label="strings.previousMonth"
                  :aria-disabled="!canStepBack || undefined"
                  class="astryx-date-input__touch-month-arrow"
                  :class="
                    !canStepBack
                      ? 'astryx-date-input__touch-month-arrow--unavailable'
                      : null
                  "
                  @click="stepMonth(-1)">
                  <span class="astryx-date-input__touch-month-arrow-icon">
                    <Icon icon="chevronLeft" size="sm" color="inherit" />
                  </span>
                </button>
                <button
                  type="button"
                  :aria-label="strings.nextMonth"
                  :aria-disabled="!canStepForward || undefined"
                  class="astryx-date-input__touch-month-arrow"
                  :class="
                    !canStepForward
                      ? 'astryx-date-input__touch-month-arrow--unavailable'
                      : null
                  "
                  @click="stepMonth(1)">
                  <span class="astryx-date-input__touch-month-arrow-icon">
                    <Icon icon="chevronRight" size="sm" color="inherit" />
                  </span>
                </button>
              </span>
              <span
                data-action="reset"
                :inert="isWheelOpen ? true : undefined"
                class="astryx-date-input__touch-header-reset"
                :class="
                  isWheelOpen
                    ? 'astryx-date-input__touch-header-reset--hidden'
                    : null
                ">
                <Button
                  variant="ghost"
                  size="sm"
                  class="astryx-date-input__touch-reset-button"
                  :label="strings.resetPicking"
                  @click="handleReset" />
              </span>
            </div>
            <div
              aria-hidden="true"
              class="astryx-date-input__touch-weekdays"
              :class="
                isWheelOpen ? 'astryx-date-input__touch-weekdays--hidden' : null
              ">
              <div
                v-for="weekday in weekdayHeaders"
                :key="weekday.dayOfWeek"
                class="astryx-date-input__touch-weekday">
                {{ weekday.name }}
              </div>
            </div>
            <div class="astryx-date-input__touch-body">
              <div
                data-panel="calendar"
                :inert="isWheelOpen ? true : undefined"
                class="astryx-date-input__touch-panel astryx-date-input__touch-panel--beneath"
                :class="
                  isWheelOpen
                    ? 'astryx-date-input__touch-panel--beneath-hidden'
                    : null
                ">
                <MonthScroller
                  ref="scrollerEl"
                  :month-model="monthModel"
                  :labels="labels"
                  :min-month-index="firstMonthIndex"
                  :max-month-index="lastMonthIndex"
                  :initial-month-index="monthIndex"
                  :selected-date="selectedPlainDate"
                  :today="today"
                  :is-date-disabled="isDateDisabled"
                  :week-starts-on="resolvedWeekStartsOn"
                  :onSelect="handleSelect"
                  :onVisibleMonthChange="handleVisibleMonthChange" />
              </div>
              <div
                data-panel="wheels"
                :inert="isWheelOpen ? undefined : true"
                class="astryx-date-input__touch-panel astryx-date-input__touch-panel--overlay"
                :class="
                  !isWheelOpen
                    ? 'astryx-date-input__touch-panel--overlay-hidden'
                    : null
                ">
                <MonthYearWheels
                  :month-model="monthModel"
                  :labels="labels"
                  :month-index="monthIndex"
                  :min-month-index="firstMonthIndex"
                  :max-month-index="lastMonthIndex"
                  :onChange="handleWheelChange"
                  :month-label="strings.monthWheel"
                  :year-label="strings.yearWheel"
                  :is-active="isWheelOpen"
                  :kept-day="keptDay" />
              </div>
            </div>
            <div class="astryx-date-input__touch-footer">
              <div
                :inert="isWheelOpen ? true : undefined"
                class="astryx-date-input__touch-footer-action astryx-date-input__touch-panel--beneath"
                :class="
                  isWheelOpen
                    ? 'astryx-date-input__touch-panel--beneath-hidden'
                    : null
                ">
                <Button
                  variant="primary"
                  size="md"
                  width="100%"
                  :label="strings.savePicking"
                  @click="isSheetOpen = false" />
              </div>
              <div
                :inert="isWheelOpen ? undefined : true"
                class="astryx-date-input__touch-footer-action astryx-date-input__touch-panel--overlay"
                :class="
                  !isWheelOpen
                    ? 'astryx-date-input__touch-panel--overlay-hidden'
                    : null
                ">
                <Button
                  variant="secondary"
                  size="md"
                  width="100%"
                  :label="strings.doneChoosingMonth"
                  @click="isWheelOpen = false" />
              </div>
            </div>
          </div>
        </div>
      </BottomSheet>
    </div>
  </DateInputSurface>
</template>

<script setup lang="ts">
import {getLocaleDirection} from '../../i18n';
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DateInput/TouchDateField.tsx（1487 行）

/**
 * @file TouchDateField.vue
 * @input DateInputProps 全集
 * @output 触摸表面：与 pointer surface 完全相同的关闭态控件（真 `<input>`、
 *   role=combobox、readOnly、inputMode=none）+ BottomSheet（hug 高度）里的
 *   横向月滚动（MonthScroller）、年月轮盘（MonthYearWheels）与 Save/Done。
 * @position DateInput 的三个表面之一；`presentation="bottom-sheet"` 或粗指针
 *   下的 `adaptive-bottom-sheet` 时由 DateInput.vue 选择。
 *
 * 官方三件事（见文件头注释）：
 * 1. 一屏一月：MonthScroller 的 pane 高度 = scrollport 高度并吸附；
 * 2. 滑动是主控制、箭头是备份；
 * 3. 标题是逃生口：点开后同一位置变成月/年轮盘。
 *
 * TEMP-PENDING（docs/parity/DateInput.md）：
 * - BottomSheet 拖拽/peek/键盘 inset 用已完成的 BottomSheet 组件（其偏差见
 *   docs/parity/BottomSheet.md）；
 * - 官方 wheel 物理/弹簧、滚动 steer、`moveFocusLeftBehind`、触摸手势接管、
 *   `formatCalendarMonthLabel` 的非 Gregorian 历法未移植；
 * - 官方 sheet 打开态的 DOM 未进 parity:dom fixtures（内容为最小等价实现）。
 */

import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  useId,
  watch,
} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import {Button} from '../Button';
import {Icon} from '../Icon';
import {Tooltip} from '../Tooltip';
import {useLayerId} from '../Layer';
import {Spinner} from '../Spinner';
import {VisuallyHidden} from '../VisuallyHidden';
import {BottomSheet} from '../BottomSheet';
import {
  inputDisabledFocusStyles,
  inputStatusBorderStyles,
  inputStatusFocusWithinStyles,
  inputStatusHoverShadowStyles,
  inputWrapperStyles,
  inputRowSizeStyles,
  useResolvedRequired,
  type FieldProps,
} from '../Field';
import {
  groupStyles,
  inputGroupItemProps,
  useInputGroup,
  useInputGroupInternal,
} from '../InputGroup';
import {useSize} from '../SizeContext';
import DateInputSurface from './DateInputSurface.vue';
import DateInputStatusIcon from './DateInputStatusIcon.vue';
import DateInputClearButton from './DateInputClearButton.vue';
import MonthScroller from './MonthScroller.vue';
import MonthYearWheels from './MonthYearWheels.vue';
import {getInputARIA, joinAriaIDs} from '../../utils/inputAria';
import {createDateConstraintCheck} from './DateInput.useTypedDate';
import {
  createMonthModel,
  monthLabels,
  DEFAULT_MONTH_REACH,
  type MonthLabels,
  type MonthModel,
} from './DateInput.monthModel';
import {useLocale} from '../../i18n';
import {calendarDayOfMonth, formatCalendarMonthLabel} from '../../i18n/calendarSystem';
import {resolveShownCalendar} from '../../i18n/useCalendarSystem';
import {useToday} from '../../composables/useToday';
import {useBusyAnnouncement} from '../../composables/useBusyAnnouncement';
import {
  formatSharedDate,
  normalizeDayOfWeek,
  plainDateFromISO,
  plainDateToday,
  type ISODateString,
  type PlainDate,
} from './DateInput.date';
import {useDateInputAttrs} from './useDateInputAttrs';
import {useDateInputState} from './useDateInputState';
import type {DayOfWeek} from './DateInput.types';
import {useDateInputStrings} from './DateInput.strings';
import type {DateInputProps} from './DateInput.types';

defineOptions({name: 'AstryxTouchDateField', inheritAttrs: false});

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
  entryErrorBehavior: 'complete',
  presentation: undefined,
  defaultValue: undefined,
});

const strings = useDateInputStrings();
const {rest: restProps, container, hasFieldBox} = useDateInputAttrs(props);

// ---------------------------------------------------------------------------
// 尺寸 / 组 / 禁用 / 值
// ---------------------------------------------------------------------------
const inputGroup = useInputGroup();
const inputGroupInternal = useInputGroupInternal();
const size = useSize(() => props.size, 'md');
const isDisabled = computed(
  () => props.isDisabled || inputGroupInternal.isDisabled,
);
const isEffectivelyRequired = useResolvedRequired({
  isRequired: () => props.isRequired,
  isOptional: () => props.isOptional,
});

const {currentValue, shownValue, isBusy, change} = useDateInputState();
const isEffectivelyDisabled = computed(
  () => isDisabled.value || isBusy.value,
);
const fieldStatus = computed(() => props.status);

// ---------------------------------------------------------------------------
// ids / aria
// ---------------------------------------------------------------------------
const generatedID = useId();
const idFromAttrs = computed(
  () => restProps.value.id as string | undefined,
);
const id = computed(() => idFromAttrs.value ?? generatedID);
const fieldLabelID = useId();
const inputLabelID = useId();
const descriptionID = useId();
const statusMessageID = useId();
const inputEl = ref<HTMLInputElement | null>(null);
const fieldEl = ref<HTMLElement | null>(null);

const ariaDescribedByProp = computed(
  () => restProps.value['aria-describedby'] as
    | string
    | undefined,
);
const ariaLabelledByProp = computed(
  () => restProps.value['aria-labelledby'] as
    | string
    | undefined,
);

const inputAria = computed(() =>
  getInputARIA(inputLabelID, [ariaDescribedByProp.value], inputGroup),
);
const inputLabelledBy = computed(() =>
  ariaLabelledByProp.value != null
    ? joinAriaIDs(
        inputAria.value.ariaLabelledBy ?? fieldLabelID,
        ariaLabelledByProp.value,
      )
    : inputAria.value.ariaLabelledBy,
);
const resolvedDescribedBy = computed(() =>
  joinAriaIDs(
    props.description ? descriptionID : null,
    fieldStatus.value?.message && props.statusVariant !== 'tooltip'
      ? statusMessageID
      : null,
    statusHasTooltip.value ? statusTooltipId : null,
    showsDisabledMessage.value ? disabledMessageTooltipId : null,
    ariaDescribedByProp.value,
  ),
);

// ---------------------------------------------------------------------------
// 显示值 / 月模型 / 日期选择
// ---------------------------------------------------------------------------
const resolvedPlaceholder = computed(
  () => props.placeholder ?? strings.placeholder,
);

const displayValue = computed(() => {
  const value = shownValue.value;
  if (value === undefined) return '';
  if (typeof props.format === 'function') return props.format(value);
  return formatSharedDate(plainDateFromISO(value), props.format, locale.value, calendar.value);
});

const min = computed(() => props.min);
const max = computed(() => props.max);
const isDateDisabled = createDateConstraintCheck(min, max, computed(() => props.dateConstraints));

const locale = useLocale();
const calendar = computed(() =>
  resolveShownCalendar(props.calendar ?? 'gregory', 'TouchDateField'),
);
const monthModel = computed<MonthModel>(() =>
  createMonthModel(calendar.value),
);

const today = useToday();
const resolvedWeekStartsOn = computed<DayOfWeek>(() =>
  normalizeDayOfWeek(props.weekStartsOn ?? 0),
);

const selectedPlainDate = computed<PlainDate | null>(() =>
  shownValue.value != null ? plainDateFromISO(shownValue.value) : null,
);
const keptDay = computed(() =>
  selectedPlainDate.value == null ? 1 : calendarDayOfMonth(calendar.value, selectedPlainDate.value),
);

const monthIndex = ref(0);
function syncMonthIndexFromValue(): void {
  const target = selectedPlainDate.value ?? today.value;
  if (target == null) return;
  monthIndex.value = monthModel.value.indexOf(target);
}

/** The month the scroller is anchored on when no bound names one. */
const anchorMonthIndex = computed(() =>
  monthModel.value.indexOf(today.value ?? {year: 2000, month: 1, day: 1}),
);
const firstMonthIndex = computed(() =>
  props.min != null
    ? monthModel.value.indexOf(plainDateFromISO(props.min))
    : anchorMonthIndex.value - DEFAULT_MONTH_REACH,
);
const lastMonthIndex = computed(() =>
  props.max != null
    ? monthModel.value.indexOf(plainDateFromISO(props.max))
    : anchorMonthIndex.value + DEFAULT_MONTH_REACH,
);

const labels = computed<MonthLabels>(() =>
  monthLabels(monthModel.value, locale.value),
);

const monthYearLabel = computed(() =>
  formatCalendarMonthLabel(calendar.value, monthModel.value.monthAt(monthIndex.value), locale.value, keptDay.value),
);

const weekdayHeaders = computed(() => {
  const start = resolvedWeekStartsOn.value;
  return Array.from({length: 7}, (_, index) => {
    const dayOfWeek = ((start + index) % 7) as DayOfWeek;
    return {dayOfWeek, name: labels.value.weekdayName(dayOfWeek).slice(0, 3)};
  });
});

const canStepBack = computed(() => monthIndex.value > firstMonthIndex.value);
const canStepForward = computed(() => monthIndex.value < lastMonthIndex.value);

function stepMonth(delta: number): void {
  const next = Math.min(
    lastMonthIndex.value,
    Math.max(firstMonthIndex.value, monthIndex.value + delta),
  );
  monthIndex.value = next;
  scrollerEl.value?.scrollToMonth(next);
}

function handleVisibleMonthChange(next: number): void {
  if (isWheelOpen.value) return;
  monthIndex.value = next;
}

function handleWheelChange(next: number): void {
  monthIndex.value = next;
  scrollerEl.value?.scrollToMonth(next, 'auto');
}

function handleSelect(value: ISODateString): void {
  if (isDisabled.value) return;
  fireChange(value);
}

function handleReset(): void {
  // 官方 TouchDateField.handleResetInSheet：持久 disabled 拒绝整个 reset；
  // busy-only 字段仍允许月份回滚（fireChange 自己会拦住 clear）。
  if (isDisabled.value) return;
  fireChange(undefined);

  // Reset 是「清空 + 回到当月」。当月被 min/max 范围排除时没有诚实的
  // 目标月份：值仍清空，但日历留在原地（不能 clamp 到边界冒充当月）。
  const currentMonth = monthModel.value.indexOf(today.value ?? plainDateToday());
  if (currentMonth < firstMonthIndex.value || currentMonth > lastMonthIndex.value) {
    return;
  }
  if (currentMonth === monthIndex.value) return;
  monthIndex.value = currentMonth;
  scrollerEl.value?.scrollToMonth(currentMonth, 'smooth');
}

// ---------------------------------------------------------------------------
// 值变化
// ---------------------------------------------------------------------------
function fireChange(newValue: ISODateString | undefined): void {
  if (isEffectivelyDisabled.value) return;
  change(newValue);
}

const clearFocusTimer = shallowRef<number | null>(null);

function handleClear(): void {
  fireChange(undefined);
  // 官方 handleClear：焦点在下一任务返还。清除按钮会随值消失；同一任务内
  // 焦点转移会让 iOS Safari 把页面滚到顶部。preventScroll 仍保留，覆盖普通
  // scroll-into-view。
  const field = inputEl.value;
  if (field == null) return;
  clearFocusTimer.value = window.setTimeout(() => {
    clearFocusTimer.value = null;
    field.focus({preventScroll: true});
  }, 0);
}

onBeforeUnmount(() => {
  if (clearFocusTimer.value != null) {
    clearTimeout(clearFocusTimer.value);
    clearFocusTimer.value = null;
  }
});

// ---------------------------------------------------------------------------
// BottomSheet 开关
// ---------------------------------------------------------------------------
const isSheetOpen = ref(false);
const sheetBodyEl = ref<HTMLDivElement | null>(null);
useBusyAnnouncement(
  () => isBusy.value,
  () => strings.loading,
  () => isSheetOpen.value ? sheetBodyEl.value : inputEl.value,
);
const isWheelOpen = ref(false);
const scrollerEl = ref<InstanceType<typeof MonthScroller> | null>(null);

function openSheet(): void {
  if (isEffectivelyDisabled.value) return;
  isSheetOpen.value = true;
}

function handleInputClick(event: MouseEvent): void {
  if (isEffectivelyDisabled.value) return;
  if (!isSheetOpen.value) openSheet();
  const caller = restProps.value.onClick as ((event: MouseEvent) => void) | undefined;
  caller?.(event);
}

function handleSheetOpenChange(open: boolean): void {
  isSheetOpen.value = open;
  if (!open) isWheelOpen.value = false;
}

function toggleWheels(): void {
  isWheelOpen.value = !isWheelOpen.value;
  if (!isWheelOpen.value) scrollerEl.value?.scrollToMonth(monthIndex.value, 'auto');
}

function handleInputKeyDown(event: KeyboardEvent): void {
  if (
    event.key === 'ArrowDown' ||
    event.key === 'Enter' ||
    event.key === ' ' ||
    event.key === 'Spacebar'
  ) {
    event.preventDefault();
    openSheet();
  }
  const caller = (restProps.value.onKeydown ?? restProps.value.onKeyDown) as ((event: KeyboardEvent) => void) | undefined;
  caller?.(event);
}

// ---------------------------------------------------------------------------
// Field 外壳 / 控制盒
// ---------------------------------------------------------------------------
const fieldProps = computed<FieldProps>(() => ({
  label: props.label,
  isLabelHidden: props.isLabelHidden,
  description: props.description,
  inputID: id.value,
  labelID: ariaLabelledByProp.value != null ? fieldLabelID : undefined,
  descriptionID: props.description ? descriptionID : undefined,
  isOptional: props.isOptional,
  isRequired: props.isRequired,
  isDisabled: isDisabled.value,
  status: fieldStatus.value
    ? {
        type: fieldStatus.value.type,
        message: fieldStatus.value.message,
        messageID: fieldStatus.value.message ? statusMessageID : undefined,
      }
    : undefined,
  statusVariant: props.statusVariant,
  labelTooltip: props.labelTooltip,
  width: props.width,
  xstyle: container.value.xstyle,
}));

const containerClassName = computed(() => container.value.className);
const containerStyle = computed(() => container.value.style);

const wrapperTheme = computed(() =>
  themeProps('date-input', {
    size: size.value,
    status: fieldStatus.value?.type ?? null,
    disabled: isDisabled.value ? 'disabled' : null,
  }),
);

const wrapperClass = computed(() =>
  cx(
    wrapperTheme.value.class,
    inputWrapperStyles.base,
    inputWrapperStyles.textField,
    `astryx-date-input--size-${size.value}`,
    inputRowSizeStyles[size.value],
    'astryx-date-input__touch-wrapper',
    isDisabled.value && inputWrapperStyles.disabled,
    isEffectivelyDisabled.value && inputDisabledFocusStyles.inputFocusRing,
    fieldStatus.value &&
      inputStatusBorderStyles[fieldStatus.value.type as 'warning' | 'error' | 'success'],
    fieldStatus.value &&
      !isEffectivelyDisabled.value &&
      inputStatusHoverShadowStyles[
        fieldStatus.value.type as 'warning' | 'error' | 'success'
      ],
    fieldStatus.value &&
      inputStatusFocusWithinStyles[
        fieldStatus.value.type as 'warning' | 'error' | 'success'
      ],
    inputGroup != null && groupStyles.inGroup,
    props.controlClassName,
  ),
);

const controlStyle = computed(() =>
  toStyle(props.controlXstyle, props.controlStyle),
);

const toggleClass = computed(() =>
  cx(
    'astryx-date-input__toggle',
    isEffectivelyDisabled.value && 'astryx-date-input__toggle--disabled',
  ),
);

const toggleIconTheme = computed(() =>
  themeProps('date-input-toggle-icon', {
    state: isSheetOpen.value ? 'expanded' : 'collapsed',
  }),
);

const inputClass = computed(() =>
  cx(
    'astryx-date-input__touch-input',
    isEffectivelyDisabled.value && 'astryx-date-input__touch-input--disabled',
  ),
);

const showClear = computed(
  () =>
    props.hasClear &&
    currentValue.value !== undefined &&
    !isEffectivelyDisabled.value,
);
const clearLabel = computed(() => strings.clear(props.label));

/** 状态 tooltip 的表面 id（官方 `useInputStatusIcon().describedBy`）。 */
const statusTooltipId = useLayerId() + '-description';
/** 禁用原因 tooltip 的表面 id（官方 `disabledMessageTooltip.describedBy`）。 */
const disabledMessageTooltipId = useLayerId() + '-description';
const showsDisabledMessage = computed(
  () => isDisabled.value && !!props.disabledMessage,
);
const statusHasTooltip = computed(
  () => props.statusVariant === 'tooltip' && !!fieldStatus.value?.message,
);

// ---------------------------------------------------------------------------
// 原生属性透传
// ---------------------------------------------------------------------------
const inputAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  const skip = new Set([
    'class',
    'style',
    'id',
    'onClick',
    'onKeydown',
    'onKeyDown',
    'aria-describedby',
    'aria-labelledby',
  ]);
  for (const [key, value] of Object.entries(restProps.value)) {
    if (skip.has(key)) continue;
    out[key] = value;
  }
  return out;
});

onMounted(syncMonthIndexFromValue);

watch(
  () => shownValue.value,
  () => {
    // 清空不是导航命令：Reset 自己决定是否回到当月；clear 按钮只清空。
    // 若在这里回退到 today，会让「当月越界只清不滚」的官方语义失效。
    if (selectedPlainDate.value != null) syncMonthIndexFromValue();
  },
);

watch(
  () => [props.min, props.max],
  () => syncMonthIndexFromValue(),
);

defineExpose({el: inputEl});
</script>

<style>
@layer astryx-base {
  /* 官方 TouchDateField.tsx styles.wrapper */
  .astryx-date-input__touch-wrapper {
    gap: var(--spacing-2);
  }

  /* 官方 TouchDateField.tsx styles.input */
  .astryx-date-input__touch-input {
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
    caret-color: transparent;
    cursor: pointer;
    user-select: none;
  }

  @media (pointer: coarse) {
    @supports (-webkit-touch-callout: none) {
      .astryx-date-input__touch-input {
        font-size: max(1rem, var(--text-body-size));
      }
    }
  }

  .astryx-date-input__touch-input::placeholder {
    color: var(--color-text-secondary);
  }

  .astryx-date-input__touch-input[aria-disabled='true'] {
    cursor: default;
  }

  /* 官方 TouchDateField.tsx styles.inputDisabled */
  .astryx-date-input__touch-input--disabled {
    cursor: default;
  }

  /* 官方 TouchDateField.tsx styles.surface */
  .astryx-date-input__touch-surface {
    display: flex;
    flex-direction: column;
    width: 100%;
  }

  /* 官方 TouchDateField.tsx styles.header */
  .astryx-date-input__touch-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-2);
    height: var(--size-element-lg);
  }

  /* 官方 TouchDateField.tsx styles.monthArrows / monthArrowsHidden */
  .astryx-date-input__touch-month-arrows {
    display: flex;
    align-items: center;
    gap: var(--spacing-0-5);
    margin-inline-start: auto;
    transition-property: opacity, visibility;
    transition-duration: var(--duration-fast);
    transition-timing-function: linear;
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-date-input__touch-month-arrows {
      transition-duration: 0.01s;
    }
  }

  .astryx-date-input__touch-month-arrows--hidden {
    visibility: hidden;
    opacity: 0;
    pointer-events: none;
  }

  /* 官方 TouchDateField.tsx styles.monthArrow */
  .astryx-date-input__touch-month-arrow {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    color: var(--color-text-primary);
    cursor: pointer;
  }

  @media (pointer: coarse) {
    .astryx-date-input__touch-month-arrow {
      min-height: 44px;
      min-width: 44px;
    }
  }

  /* 官方 monthArrowUnavailable */
  .astryx-date-input__touch-month-arrow--unavailable {
    visibility: hidden;
  }

  /* 官方 monthArrowIcon */
  .astryx-date-input__touch-month-arrow-icon {
    display: inline-flex;
  }

  /* 官方 rtlStyles.mirror：方向箭头在 [dir=rtl] 下水平镜像（与官方同一独立
     span；Icon 的字符串模式会覆盖调用方 className，所以不能放 Icon 上）。 */
  .astryx-date-input__touch-month-arrow-icon:is([dir='rtl'] *) {
    transform: scaleX(-1);
  }

  /* 官方 TouchDateField.tsx styles.headerReset / headerResetHidden */
  .astryx-date-input__touch-header-reset {
    display: flex;
    align-items: center;
    transition-property: opacity, visibility;
    transition-duration: var(--duration-fast);
    transition-timing-function: linear;
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-date-input__touch-header-reset {
      transition-duration: 0.01s;
    }
  }

  .astryx-date-input__touch-header-reset--hidden {
    visibility: hidden;
    opacity: 0;
    pointer-events: none;
  }

  /* 官方 TouchDateField.tsx styles.resetButton */
  @media (pointer: coarse) {
    .astryx-date-input__touch-reset-button {
      min-height: 44px;
    }
  }

  /* 官方 TouchDateField.tsx styles.title */
  .astryx-date-input__touch-title {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    height: 100%;
    padding-inline: var(--spacing-2);
    margin-inline-start: calc(-1 * var(--spacing-2));
    border-width: 0;
    border-style: none;
    border-radius: var(--radius-element);
    background-color: transparent;
    color: var(--color-text-primary);
    font-size: var(--text-large-size);
    line-height: var(--text-large-leading);
    font-weight: var(--font-weight-semibold);
    cursor: pointer;
    white-space: nowrap;
    min-width: 0;
    overflow: hidden;
  }

  .astryx-date-input__touch-title:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  /* 官方 TouchDateField.tsx styles.titleText */
  .astryx-date-input__touch-title-text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* 官方 TouchDateField.tsx styles.titleChevron / titleChevronOpen */
  .astryx-date-input__touch-title-chevron {
    display: inline-flex;
    flex-shrink: 0;
    transition-property: transform;
    transition-duration: calc(var(--duration-fast) * (1 - var(--_astryx-reduced-motion, 0)) + 0.01s * var(--_astryx-reduced-motion, 0));
    transition-timing-function: var(--ease-standard);
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-date-input__touch-title-chevron {
      transition-duration: 0.01s;
    }
  }

  .astryx-date-input__touch-title-chevron--open {
    transform: rotate(180deg);
  }

  /* 官方 TouchDateField.tsx styles.weekdays / weekdaysHidden */
  .astryx-date-input__touch-weekdays {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    height: var(--size-element-sm);
    align-items: center;
    transition-property: opacity, visibility;
    transition-duration: var(--duration-fast);
    transition-timing-function: linear;
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-date-input__touch-weekdays {
      transition-duration: 0.01s;
    }
  }

  .astryx-date-input__touch-weekdays--hidden {
    visibility: hidden;
    opacity: 0;
  }

  /* 官方 TouchDateField.tsx styles.weekday */
  .astryx-date-input__touch-weekday {
    text-align: center;
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-weight: var(--font-weight-normal);
    color: var(--color-text-secondary);
  }

  /* 官方 TouchDateField.tsx styles.body */
  .astryx-date-input__touch-body {
    display: grid;
    height: calc(6 * 44px);
    position: relative;
  }

  /* 官方 TouchDateField.tsx styles.panel */
  .astryx-date-input__touch-panel {
    grid-area: 1 / 1;
    min-width: 0;
  }

  /* 官方 TouchDateField.tsx styles.panelBeneath / panelBeneathHidden */
  .astryx-date-input__touch-panel--beneath {
    transition-property: visibility;
    transition-duration: var(--duration-fast);
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-date-input__touch-panel--beneath {
      transition-duration: 0.01s;
    }
  }

  .astryx-date-input__touch-panel--beneath-hidden {
    visibility: hidden;
    pointer-events: none;
  }

  /* 官方 TouchDateField.tsx styles.panelOverlay / panelOverlayHidden */
  .astryx-date-input__touch-panel--overlay {
    background-color: var(--color-background-surface);
    isolation: isolate;
    transition-property: opacity, visibility;
    transition-duration: var(--duration-fast);
    transition-timing-function: linear;
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-date-input__touch-panel--overlay {
      transition-duration: 0.01s;
    }
  }

  .astryx-date-input__touch-panel--overlay-hidden {
    visibility: hidden;
    opacity: 0;
    pointer-events: none;
  }

  /* 官方 TouchDateField.tsx styles.footer */
  .astryx-date-input__touch-footer {
    padding-top: var(--spacing-2);
    display: grid;
    grid-template-columns: 1fr;
  }

  /* 官方 TouchDateField.tsx styles.footerAction */
  .astryx-date-input__touch-footer-action {
    grid-area: 1 / 1;
    display: flex;
  }

  /* 官方 TouchDateField.tsx styles.sheetBody */
  .astryx-date-input__touch-sheet-body {
    padding-inline: var(--spacing-4);
    padding-top: 0;
    padding-bottom: var(--spacing-4);
  }

  /* 官方 TouchDateField.tsx styles.divider（保留稳定类，供 DateTimeInput 复用） */
  .astryx-date-input__touch-divider {
    height: var(--border-width);
    background-color: var(--color-border);
    margin-top: var(--spacing-1);
  }
}
</style>
