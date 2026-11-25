<template>
  <!-- 空占位格：相邻月关闭时仍保留一个 gridcell，网格几何不塌陷。 -->
  <div v-if="isPlaceholder" role="gridcell" class="astryx-calendar__cell" />
  <div
    v-else
    role="gridcell"
    :aria-selected="ariaSelected"
    class="astryx-calendar__cell">
    <!-- 已选范围背景 -->
    <div
      v-if="state.isInRange"
      v-bind="rangeAttrs"
      :class="rangeClasses" />
    <!-- 悬停预览范围背景 -->
    <div
      v-if="state.isInPreview"
      v-bind="previewAttrs"
      :class="previewClasses" />
    <button
      type="button"
      :data-date="day.iso"
      :aria-label="dayLabel"
      :aria-disabled="state.effectivelyDisabled ? 'true' : undefined"
      :aria-current="state.isToday ? 'date' : undefined"
      :tabindex="isTabbable ? 0 : -1"
      v-bind="{...(dayAttrs as Record<string, unknown>), ...pressable}"
      :class="dayClasses"
      @click="handleClick"
      @mouseenter="handleMouseEnter"
      @mouseleave="handleMouseLeave">{{ dayText }}</button>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Calendar/Calendar.tsx DayCell（1322-1519 行）

/**
 * @file CalendarDayCell.vue
 * @input 一天的 CalendarDay + 选择/范围/预览/今日/禁用/邻居连续性状态
 * @output 与官方 DayCell 同构的 DOM：
 *   `div[role=gridcell][aria-selected]` →（范围背景 div、预览背景 div）→
 *   `button.astryx-calendar-day[data-date][aria-label][aria-disabled]
 *    [aria-current=date][tabindex]` + data-selected/data-today/data-disabled/
 *   data-in-range/data-marker + data-astryx-pressable。
 * @position Calendar 私有日格子组件（官方同文件私有组件，Vue 拆为 SFC）。
 */

import {computed, type PropType} from 'vue';
import {themeProps} from '../../utils';
import {usePressFeedback} from '../../composables';
import type {
  CalendarDay,
  PlainDate,
} from './Calendar.types';
import {
  computeDayCellState,
  computePreviewRounding,
  computeRangeRounding,
  isEndpoint,
  type DayNeighborContinuity,
} from './Calendar.dayCellUtils';
import {plainDateFormatDayNumber} from './Calendar.utils';
import {
  registerEnglishFallback,
  useComponentTranslator,
  useLocale,
} from '../../i18n';
import calendarEnglish from '../../i18n/generated-english/Calendar/Calendar.generated';

registerEnglishFallback(calendarEnglish);
import {formatCalendarDate} from './Calendar.calendarSystem';
import {DATE_FORMAT_WITH_WEEKDAY} from './Calendar.utils';

const props = defineProps({
  day: {type: Object as PropType<CalendarDay>, required: true},
  dayIndex: {type: Number, required: true},
  mode: {type: String as PropType<'single' | 'range'>, required: true},
  selectedDate: {type: Object as PropType<PlainDate | null>, default: null},
  rangeStart: {type: Object as PropType<PlainDate | null>, default: null},
  rangeEnd: {type: Object as PropType<PlainDate | null>, default: null},
  previewStart: {type: Object as PropType<PlainDate | null>, default: null},
  previewEnd: {type: Object as PropType<PlainDate | null>, default: null},
  today: {type: Object as PropType<PlainDate | null>, default: null},
  hasOutsideDays: {type: Boolean, default: true},
  isDisabled: {type: Boolean, default: false},
  neighbors: {
    type: Object as PropType<DayNeighborContinuity>,
    required: true,
  },
  isTabbable: {type: Boolean, default: false},
  isRangeSelectionInProgress: {type: Boolean, default: false},
  /** 官方 DayCell 从 context 读的日历系统（Vue 版通过 prop 传入）。 */
  calendar: {type: String, default: 'gregory'},
});

const emit = defineEmits<{
  dayClick: [date: PlainDate];
  dayHover: [date: PlainDate | null];
}>();

const locale = useLocale();
const t = useComponentTranslator();
const pressable = usePressFeedback();

const isPlaceholder = computed(
  () => props.day.isOutside && !props.hasOutsideDays,
);

const state = computed(() =>
  computeDayCellState({
    date: props.day.date,
    dayIndex: props.dayIndex,
    mode: props.mode,
    selectedDate: props.selectedDate,
    rangeStart: props.rangeStart,
    rangeEnd: props.rangeEnd,
    previewStart: props.previewStart,
    previewEnd: props.previewEnd,
    today: props.today,
    isDisabled: props.isDisabled,
    isOutside: props.day.isOutside,
  }),
);

const endpoint = computed(() => isEndpoint(state.value));

// 焦点环的「今日」变体，与 style 条件共享同一来源（官方 markerState）。
const showsTodayRing = computed(
  () => state.value.isToday && !state.value.isSelected && !state.value.isInRange,
);
const showsTodayInRangeRing = computed(
  () => state.value.isToday && !state.value.isSelected && state.value.isInRange,
);
const markerState = computed<'today-only' | 'today-in-range' | null>(() =>
  showsTodayRing.value
    ? 'today-only'
    : showsTodayInRangeRing.value
      ? 'today-in-range'
      : null,
);

/**
 * 日按钮的可访问名称：选中/范围状态编码进 name（aria-selected 不能在
 * role=button 上），与官方逐分支一致。
 */
const dayLabel = computed(() => {
  const dateLabel = formatDateLabel(props.day.date);
  const s = state.value;
  if (s.isSelected) {
    return t('@astryx.calendar.daySelected', {date: dateLabel});
  }
  if (s.isRangeStart && s.isRangeEnd) {
    return props.isRangeSelectionInProgress
      ? t('@astryx.calendar.dayRangeStart', {date: dateLabel})
      : t('@astryx.calendar.dayRangeStartAndEnd', {
          date: dateLabel,
        });
  }
  if (s.isRangeStart) {
    return t('@astryx.calendar.dayRangeStart', {date: dateLabel});
  }
  if (s.isRangeEnd) {
    return t('@astryx.calendar.dayRangeEnd', {date: dateLabel});
  }
  if (s.isInRange) {
    return t('@astryx.calendar.dayInRange', {date: dateLabel});
  }
  return dateLabel;
});

function formatDateLabel(date: PlainDate): string {
  // 官方 formatDateLabel：formatCalendarDate(calendar, date,
  // DATE_FORMAT_WITH_WEEKDAY, locale)。
  return formatCalendarDate(
    props.calendar as Parameters<typeof formatCalendarDate>[0],
    date,
    DATE_FORMAT_WITH_WEEKDAY,
    locale.value,
  );
}

const dayText = computed(() =>
  plainDateFormatDayNumber(props.day.dayNumber, locale.value),
);

const ariaSelected = computed(() =>
  state.value.isSelected || state.value.isInRange ? 'true' : undefined,
);

// ── 已选范围背景 ─────────────────────────────────────────────
const rangeRounding = computed(() =>
  computeRangeRounding(state.value, {
    prevInRange: props.neighbors.prevInRange,
    nextInRange: props.neighbors.nextInRange,
  }),
);
const rangeAttrs = computed(() =>
  themeProps('calendar-range', {
    start: state.value.isRangeStart ? 'start' : null,
    end: state.value.isRangeEnd ? 'end' : null,
  }),
);
const rangeClasses = computed(() => {
  const r = rangeRounding.value;
  return [
    'astryx-calendar__range-bg',
    r.roundStart && 'astryx-calendar__range-bg--round-start',
    r.roundEnd && 'astryx-calendar__range-bg--round-end',
    state.value.isRangeStart && 'astryx-calendar__range-bg--inset-start',
    state.value.isRangeStart &&
      r.roundEnd &&
      'astryx-calendar__range-bg--inset-end',
    state.value.isRangeEnd && 'astryx-calendar__range-bg--inset-end',
  ];
});

// ── 悬停预览背景 ─────────────────────────────────────────────
const previewRounding = computed(() =>
  computePreviewRounding(state.value, {
    prevInPreview: props.neighbors.prevInPreview,
    nextInPreview: props.neighbors.nextInPreview,
  }),
);
const previewAttrs = computed(() =>
  themeProps('calendar-range-preview', {
    start: state.value.isPreviewStart ? 'start' : null,
    end: state.value.isPreviewEnd ? 'end' : null,
  }),
);
const previewClasses = computed(() => {
  const r = previewRounding.value;
  return [
    'astryx-calendar__preview-bg',
    r.roundStart && 'astryx-calendar__preview-bg--round-start',
    r.roundEnd && 'astryx-calendar__preview-bg--round-end',
    state.value.isPreviewStart && 'astryx-calendar__preview-bg--start',
    state.value.isPreviewEnd && 'astryx-calendar__preview-bg--end',
  ];
});

// ── 日按钮主题属性 / 类 ──────────────────────────────────────
const dayAttrs = computed(() =>
  themeProps('calendar-day', {
    selected: endpoint.value ? 'selected' : null,
    today: state.value.isToday ? 'today' : null,
    disabled: state.value.effectivelyDisabled ? 'disabled' : null,
    'in-range': state.value.isInRange ? 'in-range' : null,
    marker: markerState.value,
  }),
);
const dayClasses = computed(() => [
  'astryx-calendar__day',
  props.day.isOutside && 'astryx-calendar__day--outside',
  showsTodayRing.value && 'astryx-calendar__day--today',
  showsTodayInRangeRing.value && 'astryx-calendar__day--today-in-range',
  endpoint.value && 'astryx-calendar__day--selected',
  state.value.effectivelyDisabled && 'astryx-calendar__day--disabled',
]);

function handleClick(): void {
  if (state.value.effectivelyDisabled) return;
  emit('dayClick', props.day.date);
}

function handleMouseEnter(): void {
  if (state.value.effectivelyDisabled) return;
  emit('dayHover', props.day.date);
}

function handleMouseLeave(): void {
  emit('dayHover', null);
}

// 供父组件单元测试/断言使用（官方无对应 API）。
defineExpose({state, dayLabel});
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * dayCellStyles.cell
   * ======================================================================== */
  .astryx-calendar__cell {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: var(--size-element-md);
    box-sizing: border-box;
    padding: 2px;
    isolation: isolate;
  }

  /* ==========================================================================
   * dayCellStyles.rangeBg / dayCellTheme.rangeBg
   * ======================================================================== */
  .astryx-calendar__range-bg {
    position: absolute;
    top: 2px;
    bottom: 2px;
    inset-inline-start: 0;
    inset-inline-end: 0;
    background-color: var(--color-accent-muted);
  }
  .astryx-calendar__range-bg--round-start {
    inset-inline-start: 2px;
    border-start-start-radius: var(--radius-full);
    border-end-start-radius: var(--radius-full);
  }
  .astryx-calendar__range-bg--round-end {
    inset-inline-end: 2px;
    border-start-end-radius: var(--radius-full);
    border-end-end-radius: var(--radius-full);
  }
  .astryx-calendar__range-bg--inset-start {
    inset-inline-start: 2px;
  }
  .astryx-calendar__range-bg--inset-end {
    inset-inline-end: 2px;
  }

  /* ==========================================================================
   * dayCellStyles.previewBg / dayCellTheme.previewBg
   * ======================================================================== */
  .astryx-calendar__preview-bg {
    position: absolute;
    top: 2px;
    bottom: 2px;
    inset-inline-start: 0;
    inset-inline-end: 0;
    background-color: var(--color-overlay-hover);
  }
  .astryx-calendar__preview-bg--round-start {
    inset-inline-start: 2px;
    border-start-start-radius: var(--radius-full);
    border-end-start-radius: var(--radius-full);
  }
  .astryx-calendar__preview-bg--round-end {
    inset-inline-end: 2px;
    border-start-end-radius: var(--radius-full);
    border-end-end-radius: var(--radius-full);
  }
  .astryx-calendar__preview-bg--start {
    inset-inline-start: 2px;
    border-start-start-radius: var(--radius-full);
    border-end-start-radius: var(--radius-full);
  }
  .astryx-calendar__preview-bg--end {
    inset-inline-end: 2px;
    border-start-end-radius: var(--radius-full);
    border-end-end-radius: var(--radius-full);
  }

  /* ==========================================================================
   * dayCellStyles.day + dayCellTheme.day + focusOutline
   * ======================================================================== */
  .astryx-calendar__day {
    /* 官方 focusOutlineStyles.focusVisible（共享模块） */
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
    min-width: var(--size-element-sm);
    min-height: var(--size-element-sm);
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-full);
    border-width: 0;
    border-style: none;
    cursor: pointer;
    font-family: inherit;
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    padding: 0;
    position: relative;
    z-index: 1;
    transition-property: background-color, color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    color: var(--color-text-primary);
    background-color: transparent;
    /* 官方 interactionOverlayStyles.backgroundImage 的默认态；按压/悬停见下。 */
    background-image: none;
  }
  /* 官方 ::before 命中扩展（相邻日之间无缝隙） */
  .astryx-calendar__day::before {
    content: '';
    position: absolute;
    top: -2px;
    inset-inline-end: -2px;
    bottom: -2px;
    inset-inline-start: -2px;
  }
  .astryx-calendar__day:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-calendar__day {
      transition-property: none;
    }
  }
  .astryx-calendar__day:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* dayCellStyles.dayOutside + dayCellTheme.dayOutside */
  .astryx-calendar__day--outside {
    opacity: 0.5;
    color: var(--color-text-secondary);
  }

  /* dayCellTheme.dayToday / dayTodayInRange */
  .astryx-calendar__day--today {
    box-shadow: inset 0 0 0 1px var(--color-border-emphasized);
  }
  .astryx-calendar__day--today-in-range {
    box-shadow: inset 0 0 0 1px var(--color-text-primary);
  }

  /* dayCellTheme.daySelected（含 forced-colors 平台约定） */
  .astryx-calendar__day--selected {
    forced-color-adjust: none;
    background-color: var(--color-accent);
    color: var(--color-on-accent);
  }
  @media (forced-colors: active) {
    .astryx-calendar__day--selected {
      background-color: Highlight;
      color: HighlightText;
    }
  }

  /* dayCellStyles.dayDisabled + dayCellTheme.dayDisabled */
  .astryx-calendar__day--disabled {
    cursor: default;
    opacity: 0.3;
    background-image: none;
  }
  @media (hover: hover) {
    .astryx-calendar__day--disabled:hover:where(
        :not(:disabled, [aria-disabled='true'])
      ) {
      background-image: none;
    }
  }

  /* 官方 interactionOverlayStyles.backgroundImage（共享模块）的悬停/按压覆盖 */
  @media (hover: hover) {
    .astryx-calendar__day:where(:not(:disabled, [aria-disabled='true'])):hover {
      background-image: linear-gradient(
        var(--color-overlay-hover),
        var(--color-overlay-hover)
      );
    }
  }
  .astryx-calendar__day[data-astryx-press='on'],
  .astryx-calendar__day[data-astryx-press='fading'] {
    background-image: linear-gradient(
      var(--color-overlay-pressed),
      var(--color-overlay-pressed)
    );
  }
}
</style>
