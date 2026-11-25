<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed, ref} from 'vue';
import type {DateRange, ISODateString} from '@syntrofic/core/Calendar';

const props = withDefaults(defineProps<{
  mode: 'single' | 'range';
  value?: ISODateString;
  range?: DateRange;
  paged?: boolean;
  startYear?: number;
  startMonth?: number;
  monthCount?: number;
}>(), {startYear: 2026, startMonth: 6, monthCount: 4});

const emit = defineEmits<{
  select: [day: ISODateString];
  rangeChange: [range: DateRange | undefined];
}>();

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const anchor = ref<ISODateString>();
const selectedStart = computed(() => props.mode === 'range' ? props.range?.start ?? anchor.value : props.value);
const selectedEnd = computed(() => props.mode === 'range' ? props.range?.end : undefined);
const pad = (value: number) => String(value).padStart(2, '0');
const months = computed(() => Array.from({length: props.monthCount}, (_, index) => {
  const offset = props.startMonth + index;
  const year = props.startYear + Math.floor(offset / 12);
  const month = offset % 12;
  const lead = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  return {
    id: year + '-' + month,
    label: monthNames[month] + ' ' + year,
    cells: [
      ...Array.from({length: lead}, () => null),
      ...Array.from({length: daysInMonth}, (_, index) => ({
        day: index + 1,
        iso: (year + '-' + pad(month + 1) + '-' + pad(index + 1)) as ISODateString,
      })),
    ],
  };
}));

function select(day: ISODateString) {
  if (props.mode === 'single') {
    emit('select', day);
    return;
  }
  if (!anchor.value) {
    anchor.value = day;
    emit('rangeChange', undefined);
    return;
  }
  const start = day < anchor.value ? day : anchor.value;
  const end = day < anchor.value ? anchor.value : day;
  emit('rangeChange', {start, end});
  anchor.value = undefined;
}

function bar(day: ISODateString) {
  const start = selectedStart.value;
  const end = selectedEnd.value;
  if (!start || !end || start === end || day < start || day > end) return undefined;
  return {left: day === start ? '50%' : '0', right: day === end ? '50%' : '0'};
}
</script>

<template>
  <div class="calendar" :class="{'calendar--paged': paged}">
    <div v-if="!paged" class="weekdays weekdays--sticky">
      <div v-for="day in weekdays" :key="day" :aria-label="day" :title="day">{{ day[0] }}</div>
    </div>
    <div v-for="month in months" :key="month.id" class="calendar-month">
      <div class="month-label">{{ month.label }}</div>
      <div v-if="paged" class="weekdays">
        <div v-for="day in weekdays" :key="day" :aria-label="day" :title="day">{{ day[0] }}</div>
      </div>
      <div class="days">
        <div v-for="(cell, index) in month.cells" :key="index" class="day-cell">
          <template v-if="cell">
            <div v-if="bar(cell.iso)" class="range-bar" :style="bar(cell.iso)" />
            <button
              type="button"
              class="day"
              :class="{'day--selected': cell.iso === selectedStart || cell.iso === selectedEnd}"
              @click="select(cell.iso)">{{ cell.day }}</button>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.calendar { width: 100%; }
.calendar--paged {
  display: flex;
  gap: 24px;
  overflow-x: auto;
  overscroll-behavior: contain;
  scroll-snap-type: x mandatory;
  padding-bottom: 8px;
  align-items: start;
}
.calendar-month { padding-top: 16px; }
.calendar--paged .calendar-month { flex: 0 0 288px; min-width: 288px; scroll-snap-align: start; padding-top: 0; }
.month-label { padding: 4px 2px 10px; font-size: 15px; font-weight: 600; color: var(--color-text-primary); text-align: start; }
.calendar--paged .month-label { text-align: center; }
.weekdays, .days { display: grid; grid-template-columns: repeat(7, 1fr); }
.weekdays {
  position: relative;
  background: var(--color-background-surface);
  padding-bottom: 6px;
  border-bottom: 1px solid var(--color-border);
}
.weekdays--sticky { position: sticky; top: 0; z-index: 1; }
.weekdays > div { text-align: center; font-size: 12px; color: var(--color-text-secondary); padding: 4px 0; }
.days { row-gap: 2px; }
.calendar--paged .days { padding-top: 4px; }
.day-cell { position: relative; height: 42px; display: flex; align-items: center; justify-content: center; }
.range-bar { position: absolute; top: 4px; bottom: 4px; background: var(--color-accent-muted); }
.day {
  position: relative; width: 38px; height: 38px; border-radius: 999px; border: none;
  cursor: pointer; font: inherit; font-size: 14px; background: transparent; color: var(--color-text-primary);
}
.day--selected { background: var(--color-accent); color: var(--color-on-accent); font-weight: 600; }
</style>
