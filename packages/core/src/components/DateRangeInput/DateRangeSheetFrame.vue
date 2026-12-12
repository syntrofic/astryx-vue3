<template>
  <BottomSheet
    ref="sheet"
    :is-open="isOpen"
    :label="label"
    :height="isCompact ? 'tall' : 'hug'"
    :snap-points="isCompact ? ['448px'] : undefined"
    :padding="0"
    :final-focus-ref="finalFocusRef"
    @open-change="emit('openChange', $event)">
    <div class="astryx-date-range-input__sheet" @keydown="cancelRange">
      <div ref="header" class="astryx-date-range-input__sheet-header">
        <h2 class="astryx-date-range-input__sheet-title">{{ label }}</h2>
        <div v-if="presets?.length" class="astryx-date-range-input__preset-scroll" @focusin="revealPreset">
          <DateRangePresetList
            layout="row"
            :presets="presets"
            :value="shownRange"
            :is-disabled="isDisabled"
            :min="min"
            :max="max"
            :date-constraints="dateConstraints"
            :min-range-span="minRangeSpan"
            :max-range-span="maxRangeSpan"
            :described-by="presetDescribedBy"
            @select="choosePreset" />
        </div>
        <div v-if="isCompact" aria-hidden="true" class="astryx-date-range-input__weekday-row">
          <div v-for="day in weekdays" :key="day.dayOfWeek" class="astryx-date-range-input__weekday">
            {{ day.name }}
          </div>
        </div>
      </div>
      <RangeMonthList
        v-if="bounds"
        :key="isCompact ? 'vertical' : 'horizontal'"
        ref="list"
        v-slot="{index, titleSize}"
        :model="model"
        :first-index="bounds.first"
        :last-index="bounds.last"
        :open-index="bounds.open"
        :week-starts-on="weekStart"
        :is-compact="isCompact"
        :sticky-start="header">
        <div
          aria-hidden="true"
          class="astryx-date-range-input__month-title"
          :class="{'astryx-date-range-input__month-title--center': !isCompact}"
          :style="titleSize != null ? {'--astryx-range-title-height': titleSize + 'px'} : undefined">
          <span>{{ formatCalendarMonthLabel(calendar, model.monthAt(index), locale) }}</span>
        </div>
        <CalendarMonthGrid
          :month="model.monthAt(index)"
          :calendar="calendar"
          :value="shownRange ?? undefined"
          mode="range"
          :range-selection-start="start"
          :hovered-date="hoveredDate"
          :min="min"
          :max="max"
          :date-constraints="dateConstraints"
          :max-range-span="maxRangeSpan"
          :min-range-span="minRangeSpan"
          :has-outside-days="false"
          :has-week-numbers="false"
          :has-variable-row-count="isCompact"
          :week-starts-on="weekStart"
          :today="today"
          :pending-focus="pendingFocus"
          :is-weekday-row-hidden="isCompact"
          @day-click="pickDay"
          @day-hover="hoverDay"
          @navigate-prev="(date, offset, unit) => navigate(-1, date, offset, unit)"
          @navigate-next="(date, offset, unit) => navigate(1, date, offset, unit)"
          @pending-focus-handled="pendingFocus = null" />
      </RangeMonthList>
      <div class="astryx-date-range-input__sheet-footer">
        <Button
          variant="primary"
          size="md"
          width="100%"
          :label="t('@astryx.dateRangeInput.apply')"
          :is-disabled="!shownRange || isCommitBlocked"
          @click="apply" />
      </div>
    </div>
  </BottomSheet>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Astryx 0.7.23 DateRangeSheetFrame.tsx.
import {computed, ref, shallowRef, watch} from 'vue';
import {BottomSheet} from '../BottomSheet';
import {Button} from '../Button';
import {createMonthModel, DEFAULT_MONTH_REACH} from '../DateInput';
import {
  CalendarMonthGrid, calendarPicking, getInitialFocusDate, getWeekdayHeaders, normalizeDayOfWeek,
  useCalendarConstraints, type CalendarSystem, type DayOfWeek, type DayOfWeekName,
  type ISODateString, type PlainDate,
} from '../Calendar';
import {useAnnounce} from '../../composables/useAnnounce';
import {useMediaQuery} from '../../composables/useMediaQuery';
import {useCompactDefinition} from '../../theme/useTheme';
import {registerEnglishFallback, useComponentTranslator, useLocale} from '../../i18n';
import {formatCalendarMonthLabel} from '../../i18n/calendarSystem';
import {isRangeEqual, plainDateFromISO, plainDateToISO, useToday} from './DateRangeInput.dateUtils';
import type {DateRange, DateRangePreset} from './DateRangeInput.types';
import DateRangePresetList from './DateRangePresetList.vue';
import RangeMonthList from './RangeMonthList.vue';

const props = defineProps<{
  isOpen: boolean;
  label: string;
  value: DateRange | null;
  isCommitBlocked: boolean;
  isDisabled: boolean;
  calendar: CalendarSystem;
  min?: ISODateString;
  max?: ISODateString;
  dateConstraints?: readonly ((date: Date) => boolean)[];
  maxRangeSpan?: number;
  minRangeSpan?: number;
  weekStartsOn?: DayOfWeek | DayOfWeekName;
  presets?: readonly DateRangePreset[];
  presetDescribedBy?: string;
  finalFocusRef: HTMLElement | null;
}>();
const emit = defineEmits<{openChange: [open: boolean]; rangeComplete: [range: DateRange]; settled: []}>();
registerEnglishFallback({'@astryx.dateRangeInput.apply': 'Apply'});
const t = useComponentTranslator();
const locale = useLocale();
const announce = useAnnounce();
const today = useToday();
const compact = useCompactDefinition();
const isCompact = useMediaQuery(() => compact.value.query);
const weekStart = computed(() => normalizeDayOfWeek(props.weekStartsOn ?? 0));
const weekdays = computed(() => getWeekdayHeaders(locale.value, weekStart.value));
const model = computed(() => createMonthModel(props.calendar));
const list = shallowRef<{showMonth: (index: number) => void} | null>(null);
const sheet = shallowRef<{dialogEl: HTMLDialogElement | null} | null>(null);
const header = shallowRef<HTMLElement | null>(null);
const pendingFocus = ref<ISODateString | null>(null);
const hoveredDate = ref<ISODateString | null>(null);
const start = ref<ISODateString | null>(null);
const draft = shallowRef<DateRange>();
const shownRange = computed(() => start.value == null ? draft.value ?? props.value : null);

// A close only discards the current draft. Leave the sheet mounted for its
// native exit animation and focus restoration, including a rapid reopen.
watch(() => props.isOpen, open => {
  if (!open) return;
  start.value = null;
  draft.value = undefined;
  pendingFocus.value = null;
  hoveredDate.value = null;
});
watch(() => sheet.value?.dialogEl, (dialog, _, cleanup) => {
  if (!dialog) return;
  const closed = () => { if (!props.isOpen) emit('settled'); };
  dialog.addEventListener('close', closed);
  cleanup(() => dialog.removeEventListener('close', closed));
}, {flush: 'post'});

const bounds = computed(() => {
  const date = getInitialFocusDate({
    value: props.value ?? undefined,
    min: props.min,
    max: props.max,
    numberOfMonths: isCompact.value ? 1 : 2,
    today: today.value,
    calendar: props.calendar,
  });
  if (date == null) return null;
  const index = model.value.indexOf;
  const open = index(date);
  return {
    open,
    first: Math.min(open, props.min ? index(plainDateFromISO(props.min)) : open - DEFAULT_MONTH_REACH),
    last: Math.max(open, props.max ? index(plainDateFromISO(props.max)) : open + DEFAULT_MONTH_REACH),
  };
});

const {isDateDisabled, minDate, maxDate} = useCalendarConstraints(() => ({
  min: props.min,
  max: props.max,
  dateConstraints: props.dateConstraints,
  maxRangeSpan: props.maxRangeSpan,
  minRangeSpan: props.minRangeSpan,
  rangeAnchor: start.value ? plainDateFromISO(start.value) : null,
}));
function hoverDay(date: PlainDate | null): void {
  hoveredDate.value = date ? plainDateToISO(date) : null;
}
function pickDay(date: PlainDate): void {
  if (!props.isOpen || props.isCommitBlocked) return;
  const pick = calendarPicking.pickRangeDay(start.value, date, props.minRangeSpan);
  start.value = pick.kind === 'start' ? pick.start : null;
  if (pick.kind === 'complete') draft.value = pick.range;
  announce(calendarPicking.rangePickMessage(pick, date, t, props.calendar, locale.value));
}
function cancelRange(event: KeyboardEvent): void {
  if (calendarPicking.cancelsRangeStart(event, start.value)) start.value = null;
}
function choosePreset(range: DateRange): void {
  if (!props.isOpen || props.isCommitBlocked) return;
  start.value = null;
  draft.value = range;
  announce(calendarPicking.rangePickMessage({kind: 'complete', range}, plainDateFromISO(range.start), t, props.calendar, locale.value));
}
function apply(): void {
  if (!props.isOpen || props.isCommitBlocked || !shownRange.value) return;
  if (!isRangeEqual(shownRange.value, props.value)) emit('rangeComplete', shownRange.value);
  emit('openChange', false);
}
function navigate(delta: number, from: ISODateString, offset: number, unit?: calendarPicking.NavigationUnit): void {
  const target = calendarPicking.resolveKeyTarget({
    from: plainDateFromISO(from), delta, offset, unit,
    calendar: props.calendar, min: minDate.value, max: maxDate.value, isDateDisabled,
  });
  if (!target) return;
  const index = model.value.indexOf(target);
  if (!bounds.value || index < bounds.value.first || index > bounds.value.last) return;
  list.value?.showMonth(index);
  pendingFocus.value = plainDateToISO(target);
}
function revealPreset(event: FocusEvent): void {
  const scroller = event.currentTarget as HTMLElement;
  if (!(event.target instanceof Element) || scroller === event.target) return;
  const port = scroller.getBoundingClientRect();
  const box = event.target.getBoundingClientRect();
  const style = getComputedStyle(scroller);
  const inset = parseFloat(style.scrollPaddingLeft) || 0;
  const pastEnd = box.right - (port.right - inset);
  const pastStart = box.left - (port.left + inset);
  const delta = box.width > port.width - 2 * inset
    ? style.direction === 'rtl' ? pastEnd : pastStart
    : pastEnd > 0 ? pastEnd : Math.min(0, pastStart);
  if (delta) scroller.scrollBy?.({left: delta, behavior: 'instant'});
}
</script>

<style>
/* Copyright (c) Meta Platforms, Inc. and affiliates.
   DateRangeSheetFrame.tsx and DateRangePresetList.tsx from Astryx 0.7.23. */
@layer astryx-base {
  .astryx-date-range-input__sheet {
    display: flex;
    flex-direction: column;
    padding-inline: var(--spacing-4);
    isolation: isolate;
  }

  .astryx-date-range-input__sheet-header {
    position: sticky;
    top: 0;
    z-index: 1;
    margin-top: calc(-1 * var(--spacing-6));
    padding-top: var(--spacing-6);
    background-color: var(--color-background-surface);
  }

  .astryx-date-range-input__sheet-title {
    margin: 0;
    padding-bottom: var(--spacing-3);
    color: var(--color-text-primary);
    font-size: var(--text-large-size);
    line-height: var(--text-large-leading);
    font-weight: var(--font-weight-semibold);
  }

  .astryx-date-range-input__preset-scroll {
    display: flex;
    margin-inline: calc(-1 * var(--spacing-4));
    padding-inline: var(--spacing-4);
    scroll-padding-inline: var(--spacing-4);
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
  }

  .astryx-date-range-input__preset-row {
    display: flex;
    flex-shrink: 0;
    flex-wrap: nowrap;
    gap: var(--spacing-2);
    padding-bottom: var(--spacing-3);
  }

  .astryx-date-range-input__preset-row > .astryx-date-range-input__preset-button {
    flex-shrink: 0;
    width: auto;
    white-space: nowrap;
    padding-block: var(--spacing-1);
    padding-inline: var(--spacing-3);
    border-width: var(--border-width);
    border-style: solid;
    border-color: var(--color-border);
  }

  .astryx-date-range-input__sheet-footer {
    position: sticky;
    bottom: 0;
    z-index: 1;
    padding-block: var(--spacing-3);
    background-color: var(--color-background-surface);
  }
}

@layer astryx-base {
  .astryx-date-range-input__weekday-row {
    display: grid;
    grid-template-columns: repeat(7, minmax(min-content, 1fr));
    padding-bottom: var(--spacing-1);
    border-bottom-width: var(--border-width);
    border-bottom-style: solid;
    border-bottom-color: var(--color-border);
  }

  .astryx-date-range-input__weekday {
    text-align: center;
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
  }

  .astryx-date-range-input__month-title {
    margin: 0;
    padding-top: var(--spacing-4);
    padding-bottom: var(--spacing-2);
    color: var(--color-text-primary);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    font-weight: var(--font-weight-semibold);
  }

  .astryx-date-range-input__month-title--center {
    padding-top: 0;
    text-align: center;
  }

  .astryx-date-range-input__vertical-month > .astryx-date-range-input__month-title {
    box-sizing: border-box;
    display: flex;
    align-items: flex-end;
    height: var(--astryx-range-title-height);
  }
}
</style>
