<template>
  <div
    ref="root"
    v-bind="rootBindings"
    :style="[rootStyle, style]"
    @focusout="handleRootBlur"
    @keydown="handleCalendarKeyDown">
    <!-- Header with navigation -->
    <div class="astryx-calendar__header">
      <Button
        v-bind="navPrevTheme"
        :label="previousMonthLabel"
        variant="ghost"
        :icon="navIcon('chevronLeft')"
        :is-disabled="!canNavigatePrevious"
        is-icon-only
        @click="navigateMonth(-1)" />

      <span class="astryx-calendar__month-label">{{ monthYearLabel }}</span>

      <Button
        v-bind="navNextTheme"
        :label="nextMonthLabel"
        variant="ghost"
        :icon="navIcon('chevronRight')"
        :is-disabled="!canNavigateNext"
        is-icon-only
        @click="navigateMonth(1)" />
    </div>

    <!-- Month grids：月份未知时（SSR/水合）保留空间但隐藏并移出可达树 -->
    <div
      class="astryx-calendar__months"
      :class="{'astryx-calendar__months--pending': !isMonthKnown}"
      :aria-hidden="isMonthKnown ? undefined : 'true'"
      :inert="isMonthKnown ? undefined : true">
      <CalendarMonthGrid
        v-for="month in visibleMonths"
        :key="plainDateToISO(month.start)"
        :month="month"
        :calendar="calendar"
        :value="effectiveValue"
        :mode="mode"
        :range-selection-start="rangeSelectionStart"
        :hovered-date="hoveredDate"
        :min="min"
        :max="max"
        :date-constraints="dateConstraints"
        :max-range-span="maxRangeSpan"
        :min-range-span="minRangeSpan"
        :has-outside-days="hasOutsideDays"
        :has-week-numbers="hasWeekNumbers"
        :has-variable-row-count="hasVariableRowCount"
        :week-starts-on="weekStartsOn"
        :today="today"
        :pending-focus="claimablePendingFocus"
        @day-click="handleDayClick"
        @day-hover="handleDayHover"
        @navigate-prev="(focusedDate, offset, unit) => navigateMonth(-1, focusedDate, offset, unit)"
        @navigate-next="(focusedDate, offset, unit) => navigateMonth(1, focusedDate, offset, unit)"
        @pending-focus-handled="pendingFocus = null" />
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Calendar/Calendar.tsx（1519 行）

/**
 * @file Calendar.vue
 * @input props：mode / value / defaultValue / numberOfMonths / min / max /
 *   dateConstraints / maxRangeSpan / minRangeSpan / focusDate / hasOutsideDays /
 *   hasWeekNumbers / hasVariableRowCount / weekStartsOn / calendar / xstyle
 * @output 与官方 SSR 同构的 Calendar：根 `.astryx-calendar[data-mode]` → 头部
 *   （prev/next 按钮 + 月份标签）→ 月份容器（`aria-hidden` + `inert` 直到月份
 *   已知）→ 每个月 `div[role=grid][aria-label][aria-multiselectable]`。
 * @position Calendar 核心实现；月份网格和日格子拆为同目录私有 SFC。
 *
 * 受控/非受控（逐条对齐官方 useControllableState 语义）：
 * - `value` 提供（含 null）即受控；否则用 `defaultValue` 初始化内部状态。
 *   两种模式都发 `update:value`（`v-model:value` 可用）与 `change`。
 * - `focusDate` 与月份更新监听器同时提供时，可见月份受控。监听器可来自
 *   `onFocusDateChange` 或 `v-model:focus-date`。
 *
 * i18n（Wave 9 接线，与官方同模式）：`useComponentTranslator()` +
 * `registerEnglishFallback(generated-english/Calendar/Calendar.generated)` 提供
 * 文案，`useLocale()` 提供日期格式化 locale；Provider 的 locale 变化时月份标签、
 * 日格 aria-label、月份导航行为都响应式更新。
 *
 * Vue 历法计算见 Calendar.calendarSystem.ts。模板 ref 暴露根元素与导航方法，
 * `containerRef` 和 `handleRef` 分别接收根元素和导航句柄。
 */

import {computed, h, onMounted, ref, useTemplateRef, watch} from 'vue';
import {mergeProps, themeProps, toStyle} from '../../utils';
import {
  isElement,
  mergeRefs,
  useAnnounce,
} from '../../composables';
import {useToday} from '../../composables/useToday';
import {Button} from '../Button';
import {Icon} from '../Icon';
import CalendarMonthGrid from './CalendarMonthGrid.vue';
import type {
  CalendarHandle,
  CalendarRuntimeProps,
  DateRange,
  ISODateString,
  NavigationUnit,
  PlainDate,
} from './Calendar.types';
import {
  DATE_FORMAT_WITH_WEEKDAY,
  normalizeDayOfWeek,
  plainDateAddDays,
  plainDateDiffDays,
  plainDateFromISO,
  plainDateIsAfter,
  plainDateIsBefore,
  plainDateIsEqual,
  plainDateToDate,
  plainDateToISO,
} from './Calendar.utils';
import {
  calendarAddMonths,
  calendarMonthOf,
  calendarShiftMonths,
  calendarShiftYears,
  formatCalendarDate,
  formatCalendarMonthLabel,
  isInCalendarMonth,
  resolveShownCalendar,
} from './Calendar.calendarSystem';
import {getInitialFocusDate} from './Calendar.getInitialFocusDate';
import {useCalendarConstraints} from './useCalendarConstraints';
import {
  registerEnglishFallback,
  useCalendarSystem,
  useComponentTranslator,
  useLocale as useI18nLocale,
} from '../../i18n';
import calendarEnglish from '../../i18n/generated-english/Calendar/Calendar.generated';

registerEnglishFallback(calendarEnglish);

defineOptions({name: 'AstryxCalendar'});

const props = withDefaults(defineProps<CalendarRuntimeProps>(), {
  numberOfMonths: 1,
  hasOutsideDays: true,
  hasWeekNumbers: false,
  hasVariableRowCount: false,
  weekStartsOn: 0,
});

const emit = defineEmits<{
  /** 官方 `onChange` 和 Vue `@change` 共用的事件。 */
  change: [value: ISODateString | DateRange, valueAsDate?: Date];
  /** `v-model:value` 支持（受控/非受控同发）。 */
  'update:value': [value: ISODateString | DateRange | null];
  /** 官方 `onFocusDateChange` 的事件形态。 */
  focusDateChange: [focusDate: ISODateString];
  /** `v-model:focus-date` 支持。 */
  'update:focusDate': [focusDate: ISODateString];
}>();

const locale = useI18nLocale();
const t = useComponentTranslator();
const announce = useAnnounce();
const root = useTemplateRef<HTMLDivElement>('root');
watch([root, () => props.containerRef], ([element, target], _, onCleanup) => {
  if (!element || !target) return;
  const detach = mergeRefs(target)(element);
  if (detach) onCleanup(detach);
}, {flush: 'post'});

// The month math needs a date before the opening month is known (server
// render, hydration). The grid it lays out is hidden.
const UNKNOWN_MONTH_STAND_IN = plainDateFromISO('1970-01-01');

const providerCalendar = useCalendarSystem(undefined, 'Calendar');
const calendar = computed(() =>
  resolveShownCalendar(
    props.calendar ?? providerCalendar.value ?? 'gregory',
    'Calendar',
  ),
);
const weekStartsOn = computed(() => normalizeDayOfWeek(props.weekStartsOn));

// `numberOfMonths` is typed `1 | 2`; defensively clamp runtime values.
const numberOfMonths = computed<1 | 2>(() =>
  props.numberOfMonths === 2 ? 2 : 1,
);

// Today is unknown on the server and while hydrating, so the hydrating render
// matches the server markup.
const today = useToday();

// Internal state for uncontrolled mode
const internalValue = ref<ISODateString | DateRange | undefined>(
  props.defaultValue,
);

// Range selection in progress (first click made, waiting for second)
const rangeSelectionStart = ref<ISODateString | null>(null);
// Hovered date for range preview
const hoveredDate = ref<ISODateString | null>(null);
// Pending focus target after month navigation
const pendingFocus = ref<ISODateString | null>(null);

const effectiveValue = computed<ISODateString | DateRange | undefined>(
  () => (props.value !== undefined ? props.value : internalValue.value) ?? undefined,
);

const minDateForKeys = computed(() =>
  props.min ? plainDateFromISO(props.min) : null,
);
const maxDateForKeys = computed(() =>
  props.max ? plainDateFromISO(props.max) : null,
);

/** The month to open on: the focus date, else the value, else today clamped. */
function getOpeningFocusDate(): PlainDate | null {
  return getInitialFocusDate({
    focusDate: props.focusDate,
    value: effectiveValue.value,
    min: props.min,
    max: props.max,
    numberOfMonths: numberOfMonths.value,
    today: today.value,
    calendar: calendar.value,
  });
}

// Focus date state (which month is visible). Null only while the opening month
// waits for today.
const internalFocusDate = ref<PlainDate | null>(getOpeningFocusDate());

// A controlled focus date can report changes through either Vue listener.
const isControlledFocus = computed(
  () => props.focusDate !== undefined &&
    (props.onFocusDateChange !== undefined || props['onUpdate:focusDate'] !== undefined),
);

// Store the opening month in the first render that knows today, so a later
// pick or value change does not move the shown months.
watch(today, knownToday => {
  if (
    !isControlledFocus.value &&
    internalFocusDate.value == null &&
    knownToday != null
  ) {
    internalFocusDate.value = getOpeningFocusDate();
  }
});

const openingFocusDate = computed<PlainDate | null>(() => {
  if (
    !isControlledFocus.value &&
    internalFocusDate.value == null &&
    today.value != null
  ) {
    return getOpeningFocusDate();
  }
  return null;
});

const knownFocusDate = computed<PlainDate | null>(() => {
  if (isControlledFocus.value) {
    return plainDateFromISO(props.focusDate!);
  }
  return internalFocusDate.value ?? openingFocusDate.value;
});
// Before the month is known the grid is hidden, and the month math below uses
// a stand-in date that nothing can act on before hydration ends.
const isMonthKnown = computed(() => knownFocusDate.value != null);
const focusDate = computed<PlainDate>(
  () => knownFocusDate.value ?? UNKNOWN_MONTH_STAND_IN,
);

const focusIso = computed(() => plainDateToISO(focusDate.value));
const baseMonth = computed(() =>
  calendarMonthOf(calendar.value, plainDateFromISO(focusIso.value)),
);
const visibleMonths = computed(() =>
  Array.from({length: numberOfMonths.value}, (_, i) =>
    calendarAddMonths(calendar.value, baseMonth.value, i),
  ),
);
const lastVisibleMonth = computed(
  () => visibleMonths.value[visibleMonths.value.length - 1]!,
);

/**
 * A pending target is claimed by the grid that shows its month, or dropped by
 * the next focus move that is not onto the target day.
 */
const claimablePendingFocus = computed<ISODateString | null>(() => {
  if (pendingFocus.value == null) return null;
  const target = plainDateFromISO(pendingFocus.value);
  return visibleMonths.value.some(month => isInCalendarMonth(target, month))
    ? pendingFocus.value
    : null;
});

function handleRootBlur(e: FocusEvent): void {
  props.onBlur?.(e);
  if (e.defaultPrevented) return;
  const movesToTarget =
    isElement(e.relatedTarget) &&
    e.relatedTarget.getAttribute('data-date') === pendingFocus.value;
  if (pendingFocus.value != null && !movesToTarget) {
    pendingFocus.value = null;
  }
}

// Each month is its own stand-alone label; join with an en dash.
const monthYearLabel = computed(() =>
  isMonthKnown.value
    ? visibleMonths.value
        .map(m => formatCalendarMonthLabel(calendar.value, m, locale.value))
        .join(' – ')
    : '',
);

// Announce the newly visible month to screen readers whenever it changes.
const isInitialRenderRef = ref(true);
watch(monthYearLabel, label => {
  if (isInitialRenderRef.value || label === '') {
    isInitialRenderRef.value = label === '';
    return;
  }
  announce(label);
});

// A month button is available while a day past the shown months is in range.
const canNavigatePrevious = computed(
  () =>
    isMonthKnown.value &&
    (minDateForKeys.value == null ||
      plainDateIsBefore(minDateForKeys.value, baseMonth.value.start)),
);
const canNavigateNext = computed(
  () =>
    isMonthKnown.value &&
    (maxDateForKeys.value == null ||
      plainDateIsAfter(maxDateForKeys.value, lastVisibleMonth.value.end)),
);

// The same constraint view the grids use, so a key can resolve its target
// before the month changes.
const rootRangeAnchor = computed(() =>
  props.mode === 'range' && rangeSelectionStart.value
    ? plainDateFromISO(rangeSelectionStart.value)
    : null,
);
const {isDateDisabled: isRootDateDisabled} = useCalendarConstraints(() => ({
  min: props.min,
  max: props.max,
  dateConstraints: props.dateConstraints,
  maxRangeSpan: props.maxRangeSpan,
  minRangeSpan: props.minRangeSpan,
  rangeAnchor: rootRangeAnchor.value,
}));

function firstEnabledDayOfMonth(
  month: ReturnType<typeof calendarMonthOf>,
  isDisabled: (pd: PlainDate) => boolean,
): PlainDate | null {
  for (let offset = 0; offset < month.length; offset += 1) {
    const pd = plainDateAddDays(month.start, offset);
    if (!isDisabled(pd)) return pd;
  }
  return null;
}

function formatDateLabel(date: PlainDate): string {
  return formatCalendarDate(
    calendar.value,
    date,
    DATE_FORMAT_WITH_WEEKDAY,
    locale.value,
  );
}

/**
 * Month / day / year navigation. The Previous/Next buttons move the month with
 * no focused day; keyboard moves resolve their target day first and decide by
 * that.
 */
function navigateMonth(
  delta: number,
  focusedDate?: ISODateString,
  offset?: number,
  unit: NavigationUnit = 'days',
): void {
  // The Previous/Next buttons move the month with no focused day.
  if (!focusedDate) {
    if (
      (delta < 0 && !canNavigatePrevious.value) ||
      (delta > 0 && !canNavigateNext.value)
    ) {
      return;
    }
    const newPd = calendarAddMonths(calendar.value, baseMonth.value, delta).start;
    emit('focusDateChange', plainDateToISO(newPd));
    emit('update:focusDate', plainDateToISO(newPd));
    if (!isControlledFocus.value) {
      internalFocusDate.value = newPd;
    }
    return;
  }

  const currentPd = plainDateFromISO(focusedDate);
  const inRange = (pd: PlainDate) =>
    !(minDateForKeys.value && plainDateIsBefore(pd, minDateForKeys.value)) &&
    !(maxDateForKeys.value && plainDateIsAfter(pd, maxDateForKeys.value));
  let targetPd: PlainDate;
  if (unit === 'months' || unit === 'years') {
    // A page or a year step keeps the day of the calendar month and clamps it
    // to the target month's length.
    const candidate =
      unit === 'years'
        ? calendarShiftYears(calendar.value, currentPd, delta)
        : calendarShiftMonths(calendar.value, currentPd, delta);
    if (!inRange(candidate)) return;
    if (isRootDateDisabled(candidate)) {
      const firstEnabled = firstEnabledDayOfMonth(
        calendarMonthOf(calendar.value, candidate),
        isRootDateDisabled,
      );
      if (firstEnabled == null) return;
      targetPd = firstEnabled;
    } else {
      targetPd = candidate;
    }
  } else {
    // Walk the arrow's direction to the first enabled day, up to a year away.
    const step = delta * (offset ?? 7);
    let candidate = plainDateAddDays(currentPd, step);
    let found: PlainDate | null = null;
    while (Math.abs(plainDateDiffDays(currentPd, candidate)) <= 366) {
      if (!inRange(candidate)) return;
      if (!isRootDateDisabled(candidate)) {
        found = candidate;
        break;
      }
      candidate = plainDateAddDays(candidate, step);
    }
    if (found == null) return;
    targetPd = found;
  }

  // Focus moves to the target; the months change only when the target's month
  // is not already shown. The view shifts the least it can in the key's
  // direction.
  const resolved: PlainDate = targetPd;
  pendingFocus.value = plainDateToISO(resolved);
  const isBeforeShown = plainDateIsBefore(resolved, baseMonth.value.start);
  if (
    !isBeforeShown &&
    !plainDateIsAfter(resolved, lastVisibleMonth.value.end)
  ) {
    return;
  }
  const targetMonth = calendarMonthOf(calendar.value, resolved);
  const newPd = isBeforeShown
    ? targetMonth.start
    : calendarAddMonths(
        calendar.value,
        targetMonth,
        -(numberOfMonths.value - 1),
      ).start;
  emit('focusDateChange', plainDateToISO(newPd));
  emit('update:focusDate', plainDateToISO(newPd));
  if (!isControlledFocus.value) {
    internalFocusDate.value = newPd;
  }
}

/** Escape cancels an in-progress range selection. */
function handleCalendarKeyDown(e: KeyboardEvent): void {
  props.onKeyDown?.(e);
  if (e.defaultPrevented) return;
  if (
    props.mode === 'range' &&
    rangeSelectionStart.value !== null &&
    e.key === 'Escape'
  ) {
    rangeSelectionStart.value = null;
    e.preventDefault();
    e.stopPropagation();
  }
}

function setValue(value: ISODateString | DateRange): void {
  internalValue.value = value;
  emit('update:value', value);
}

/** Day click handler (official handleDayClick 逐行移植). */
function handleDayClick(date: PlainDate): void {
  const iso = plainDateToISO(date);

  if (props.mode !== 'range') {
    setValue(iso);
    emit('change', iso, plainDateToDate(date));
    return;
  }

  // Range mode
  if (rangeSelectionStart.value === null) {
    // First click - start the range. Speak the range progress through the same
    // polite live region (the grid does not move, so no month announcement).
    rangeSelectionStart.value = iso;
    announce(
      t('@astryx.calendar.rangeStartAnnounce', {
        date: formatDateLabel(date),
      }),
    );
    return;
  }

  // Second click - complete the range
  const startPd = plainDateFromISO(rangeSelectionStart.value);

  // Clicking the anchor again commits a one-day range when the minimum span
  // allows it; longer minimums clear the in-progress start instead.
  if (
    plainDateIsEqual(date, startPd) &&
    (props.minRangeSpan ?? 1) > 1
  ) {
    rangeSelectionStart.value = null;
    announce(
      t('@astryx.calendar.rangeClearedAnnounce', {
        date: formatDateLabel(date),
      }),
    );
    return;
  }

  let start: ISODateString;
  let end: ISODateString;
  // Ensure start <= end
  if (plainDateIsBefore(date, startPd)) {
    start = iso;
    end = rangeSelectionStart.value;
  } else {
    start = rangeSelectionStart.value;
    end = iso;
  }

  const range: DateRange = {start, end};
  setValue(range);
  rangeSelectionStart.value = null;
  emit('change', range);
  // Completed-range announcement, in chronological order.
  announce(
    t('@astryx.calendar.rangeCompleteAnnounce', {
      start: formatDateLabel(plainDateFromISO(start)),
      end: formatDateLabel(plainDateFromISO(end)),
    }),
  );
}

function handleDayHover(date: PlainDate | null): void {
  hoveredDate.value = date ? plainDateToISO(date) : null;
}

// ── 主题属性 / 样式 ─────────────────────────────────────────
const mode = computed(() => props.mode ?? 'single');
const rootBindings = computed(() => mergeProps(themeProps('calendar', {mode: mode.value}), props.className));
const rootStyle = computed(() => toStyle(props.xstyle));

const navPrevTheme = computed(() =>
  themeProps('calendar-nav', {
    nav: 'prev',
    disabled: !canNavigatePrevious.value ? 'disabled' : null,
  }),
);
const navNextTheme = computed(() =>
  themeProps('calendar-nav', {
    nav: 'next',
    disabled: !canNavigateNext.value ? 'disabled' : null,
  }),
);

const previousMonthLabel = computed(() =>
  t('@astryx.calendar.previousMonth'),
);
const nextMonthLabel = computed(() => t('@astryx.calendar.nextMonth'));

/**
 * 箭头外层 span：官方把 RTL 镜像放在独立元素上（Icon 的字符串模式会覆盖
 * 调用方 className，所以不能把 mirror 放到 Icon 上）。
 */
function navIcon(name: 'chevronLeft' | 'chevronRight') {
  return h(
    'span',
    {class: 'astryx-calendar__nav-icon'},
    h(Icon, {icon: name, size: 'sm', color: 'inherit'}),
  );
}

// ── 命令式句柄（官方 handleRef / CalendarHandle） ───────────
const handle: CalendarHandle = {
  navigateTo: (date: ISODateString) => {
    if (isControlledFocus.value) {
      emit('focusDateChange', date);
      emit('update:focusDate', date);
    } else {
      internalFocusDate.value = plainDateFromISO(date);
    }
  },
};
defineExpose({...handle, el: root});

onMounted(() => {
  watch(() => props.handleRef, (target, _previous, onCleanup) => {
    const publish = mergeRefs(target);
    publish(handle);
    onCleanup(() => publish(null));
  }, {immediate: true, flush: 'post'});
  // 水合后 today 变为已知：watch(today) 在 flush 前触发，这里兜底。
  if (
    !isControlledFocus.value &&
    internalFocusDate.value == null &&
    today.value != null
  ) {
    internalFocusDate.value = getOpeningFocusDate();
  }
});
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * calendarStyles.calendar
   * ======================================================================== */
  .astryx-calendar {
    display: inline-block;
    padding: var(--spacing-3);
    min-width: 220px;
  }

  /* calendarStyles.header */
  .astryx-calendar__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: var(--spacing-2);
    gap: var(--spacing-2);
  }

  /* calendarStyles.monthYearLabel */
  .astryx-calendar__month-label {
    flex: 1;
    text-align: center;
    font-weight: var(--font-weight-semibold);
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    color: var(--color-text-primary);
  }

  /* calendarStyles.monthsPending */
  .astryx-calendar__months--pending {
    visibility: hidden;
  }

  /* calendarStyles.monthsContainer */
  .astryx-calendar__months {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-4);
  }

  /* calendarStyles.navIcon + 官方 rtlStyles.mirror */
  .astryx-calendar__nav-icon {
    display: inline-flex;
  }
  .astryx-calendar__nav-icon:is([dir='rtl'] *) {
    transform: scaleX(-1);
  }
}
</style>
