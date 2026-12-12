<template>
  <div class="astryx-date-range-input__popover-scroll">
    <div class="astryx-date-range-input__popover-layout">
      <DateRangePresetList
        v-if="presets?.length"
        layout="sidebar"
        :presets="presets"
        :value="value"
        :is-disabled="isDisabled"
        :min="min"
        :max="max"
        :date-constraints="dateConstraints"
        :min-range-span="minRangeSpan"
        :max-range-span="maxRangeSpan"
        :described-by="presetDescribedBy"
        @select="emit('select', $event)" />
      <Calendar
        :class="presets?.length ? 'astryx-date-range-input__calendar-pane' : null"
        mode="range"
        :value="optimisticValue"
        :min="min"
        :max="max"
        :date-constraints="dateConstraints"
        :max-range-span="maxRangeSpan"
        :min-range-span="minRangeSpan"
        :number-of-months="numberOfMonths"
        :week-starts-on="weekStartsOn"
        :calendar="calendar"
        @change="select" />
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Calendar and the sidebar are loaded together before the popover opens.
import {Calendar, type CalendarSystem, type DayOfWeek, type DayOfWeekName, type ISODateString} from '../Calendar';
import type {DateRange, DateRangePreset} from './DateRangeInput.types';
import DateRangePresetList from './DateRangePresetList.vue';
defineProps<{
  value: DateRange | null;
  optimisticValue: DateRange | null;
  isDisabled: boolean;
  calendar: CalendarSystem;
  min?: ISODateString;
  max?: ISODateString;
  dateConstraints?: readonly ((date: Date) => boolean)[];
  maxRangeSpan?: number;
  minRangeSpan?: number;
  numberOfMonths?: 1 | 2;
  weekStartsOn?: DayOfWeek | DayOfWeekName;
  presets?: readonly DateRangePreset[];
  presetDescribedBy?: string;
}>();
const emit = defineEmits<{select: [range: DateRange]}>();
function select(value: DateRange | ISODateString | null): void {
  if (value && typeof value !== 'string') emit('select', value);
}
</script>
