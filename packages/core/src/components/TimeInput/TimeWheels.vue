<template>
  <Wheel
    ref="hourWheel"
    :label="t('@astryx.dateTimeInput.hourWheel')"
    :options="hours"
    :value="columnValue(shown, 'hour', hourFormat)"
    :is-active="isActive"
    :on-change="value => restOn('hour', Number(value))" />
  <Wheel
    ref="minuteWheel"
    :label="t('@astryx.dateTimeInput.minuteWheel')"
    :options="minutes"
    :value="shown.minute"
    :is-active="isActive"
    :is-looping="isTouch"
    :on-change="value => restOn('minute', Number(value))" />
  <Wheel
    v-if="hasSeconds"
    ref="secondWheel"
    :label="t('@astryx.dateTimeInput.secondWheel')"
    :options="seconds"
    :value="shown.second"
    :is-active="isActive"
    :on-change="value => restOn('second', Number(value))" />
  <Wheel
    v-if="hourFormat === '12h'"
    ref="meridiemWheel"
    :label="t('@astryx.dateTimeInput.meridiemWheel')"
    :options="meridiems"
    :value="meridiemOf(shown.hour)"
    :is-active="isActive"
    :on-change="value => restOn('meridiem', Number(value))" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from @astryxdesign/core@0.7.17 TimeInput/TimeWheels.tsx.

import {computed, useTemplateRef} from 'vue';
import {TOUCH_QUERY, useMediaQuery} from '../../composables';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/TimeInput/TimeWheels.generated';
import type {ISOTimeString} from '../../utils/timeParser';
import {Wheel} from '../DateInput';
import {
  columnValue,
  columnsToTurn,
  displayedTime,
  hour24From12,
  hourRows,
  hourRowsInHalf,
  meridiemOf,
  meridiemRows,
  minuteRows,
  restingTime,
  secondRows,
  turnColumn,
  wheelBounds,
  type TimeColumn,
  type TimeParts,
} from './timeWheelRules';

registerEnglishFallback(english);

const props = defineProps<{
  time: TimeParts;
  hourFormat: '12h' | '24h';
  hasSeconds: boolean;
  min?: ISOTimeString;
  max?: ISOTimeString;
  isActive: boolean;
  onCommit: (time: TimeParts) => void;
}>();

const t = useComponentTranslator();
const isTouch = useMediaQuery(TOUCH_QUERY);
const bounds = computed(() => wheelBounds(props.min, props.max));
const shown = computed(() => displayedTime(props.time, props.hasSeconds));
const hour = computed(() => props.time.hour);
const minute = computed(() => props.time.minute);
const hours = computed(() => {
  const rows = isTouch.value ? hourRows : hourRowsInHalf;
  return rows(hour.value, props.hourFormat, bounds.value);
});
const minutes = computed(() => minuteRows(hour.value, props.hasSeconds, bounds.value));
const seconds = computed(() => secondRows(hour.value, minute.value, bounds.value));
const meridiems = computed(() => meridiemRows({
  am: t('@astryx.dateTimeInput.meridiemAM'),
  pm: t('@astryx.dateTimeInput.meridiemPM'),
}, bounds.value));
const rows = {hour: hours, minute: minutes, second: seconds, meridiem: meridiems};
const handles = {
  hour: useTemplateRef<InstanceType<typeof Wheel>>('hourWheel'),
  minute: useTemplateRef<InstanceType<typeof Wheel>>('minuteWheel'),
  second: useTemplateRef<InstanceType<typeof Wheel>>('secondWheel'),
  meridiem: useTemplateRef<InstanceType<typeof Wheel>>('meridiemWheel'),
};

// A companion column's programmatic arrival must not commit the time again.
const spins = new Map<TimeColumn, {value: number}>();

function restOn(column: TimeColumn, value: number): void {
  if (spins.get(column)?.value === value) return;
  const from = shown.value;
  const turned = !isTouch.value && column === 'hour' && props.hourFormat === '12h'
    ? {...from, hour: hour24From12(value, meridiemOf(from.hour))}
    : turnColumn(from, column, value, props.hourFormat);
  const next = restingTime(turned, props.hasSeconds, bounds.value);

  if (isTouch.value) {
    for (const turn of columnsToTurn(from, column, value, next, props)) {
      const index = rows[turn.column].value.findIndex(row => row.value === turn.value);
      const handle = handles[turn.column].value;
      if (index < 0 || handle == null) continue;
      const spin = {value: turn.value};
      spins.set(turn.column, spin);
      void handle.spinTo(index).finally(() => {
        if (spins.get(turn.column) === spin) spins.delete(turn.column);
      });
    }
  }

  if (next.hour !== from.hour || next.minute !== from.minute || next.second !== from.second) {
    props.onCommit(next);
  }
}
</script>
