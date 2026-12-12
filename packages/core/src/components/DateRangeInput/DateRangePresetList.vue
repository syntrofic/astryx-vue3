<template>
  <div
    role="group"
    v-bind="themeProps('date-range-input-presets')"
    :class="layout === 'row' ? 'astryx-date-range-input__preset-row' : 'astryx-date-range-input__preset-sidebar'"
    :aria-label="t('@astryx.dateRangeInput.presetDateRanges')">
    <button
      v-for="preset in resolvePresets()"
      :key="preset.label"
      v-bind="themeProps('date-range-input-preset', {
        selected: preset.isActive ? 'selected' : null,
        disabled: preset.isDisabled ? 'disabled' : null,
      })"
      type="button"
      class="astryx-date-range-input__preset-button"
      :class="[
        focusOutlineStyles.focusVisible,
        preset.isActive && 'astryx-date-range-input__preset-button--active',
        preset.isDisabled && 'astryx-date-range-input__preset-button--disabled',
      ]"
      :aria-current="preset.isActive ? 'true' : undefined"
      :aria-disabled="preset.isDisabled || undefined"
      :aria-describedby="describedBy"
      @click="!preset.isDisabled && emit('select', preset.range)">
      {{ preset.label }}
    </button>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Astryx 0.7.23 DateRangePresetList.tsx.
import {focusOutlineStyles, themeProps} from '../../utils';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import {useCalendarConstraints, type ISODateString} from '../Calendar';
import type {DateRange, DateRangePreset} from './DateRangeInput.types';
import {isRangeEqual, plainDateDiffDays, plainDateFromISO} from './DateRangeInput.dateUtils';

registerEnglishFallback({'@astryx.dateRangeInput.presetDateRanges': 'Preset date ranges'});
const t = useComponentTranslator();
const props = defineProps<{
  layout: 'sidebar' | 'row';
  presets: readonly DateRangePreset[];
  value: DateRange | null;
  isDisabled: boolean;
  min?: ISODateString;
  max?: ISODateString;
  dateConstraints?: readonly ((date: Date) => boolean)[];
  minRangeSpan?: number;
  maxRangeSpan?: number;
  describedBy?: string;
}>();
const emit = defineEmits<{select: [range: DateRange]}>();
const constraints = useCalendarConstraints(() => ({
  min: props.min,
  max: props.max,
  dateConstraints: props.dateConstraints,
}));

// Presets are independent of a partial pick. Span limits count both endpoints.
function resolvePresets() {
  return props.presets.map(preset => {
    const range = preset.getRange();
    const start = plainDateFromISO(range.start);
    const end = plainDateFromISO(range.end);
    const span = Math.abs(plainDateDiffDays(start, end)) + 1;
    return {
      label: preset.label,
      range,
      isActive: isRangeEqual(props.value, range),
      isDisabled: props.isDisabled ||
        (props.maxRangeSpan != null && span > props.maxRangeSpan) ||
        (props.minRangeSpan != null && span < props.minRangeSpan) ||
        constraints.isDateDisabled(start) || constraints.isDateDisabled(end),
    };
  });
}
</script>
