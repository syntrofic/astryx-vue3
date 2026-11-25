<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import type {DateRange, ISODateString} from '@syntrofic/core/Calendar';
import {Grid} from '@syntrofic/core/Grid';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {ToggleButton} from '@syntrofic/core/ToggleButton';
import PrototypeScreen from '../PrototypeScreen.vue';
import PrototypeSheet from '../PrototypeSheet.vue';
import PrototypeTapField from '../PrototypeTapField.vue';
import Note from './PrototypeFieldNote.vue';
import FieldIcon from './PrototypeFieldIcon.vue';
import Calendar from './PrototypeScrollCalendar.vue';

const props = defineProps<{id: 'dateinput' | 'datetimeinput' | 'daterangeinput'; tablet?: boolean}>();
const rangeMode = computed(() => props.id === 'daterangeinput');
const hasTime = computed(() => props.id === 'datetimeinput');
const title = computed(() => rangeMode.value ? 'DateRangeInput' : hasTime.value ? 'DateTimeInput' : 'DateInput');
const label = computed(() => rangeMode.value ? 'Trip dates' : hasTime.value ? 'Starts at' : 'Due date');
const placeholder = computed(() => rangeMode.value ? 'Pick a range' : hasTime.value ? 'Pick date & time' : 'Pick a date');
const snapPoints = computed(() => props.tablet ? (hasTime.value ? [0.92] : undefined)
  : [props.id === 'dateinput' ? 392 : 448, 0.92]);
const open = ref(false);
const date = ref<ISODateString>();
const time = ref<string>();
const range = ref<DateRange>();
const segment = ref('date');
const times = Array.from({length: 24}, (_, hour) => String(hour).padStart(2, '0') + ':00');
const fieldValue = computed(() => {
  if (rangeMode.value) return range.value?.start && range.value.end ? range.value.start + ' → ' + range.value.end : undefined;
  if (hasTime.value) return date.value && time.value ? date.value + ' · ' + time.value : undefined;
  return date.value;
});

function show() {
  segment.value = 'date';
  open.value = true;
}
function pickDate(value: ISODateString) {
  date.value = value;
  if (!hasTime.value) open.value = false;
}
</script>

<template>
  <PrototypeScreen :title="title">
    <Note v-if="hasTime">
      Date and time are <b>separate targets</b>, like the iOS compact picker: a <b>Date / Time</b>
      switch beside the title reveals one picker at a time. Pick a day, then <b>tap Time</b> to choose
      an hour; Confirm stays pinned and enables once both are set. On a wide sheet the same switch stays
      — the Date view just shows <b>two months side by side</b> and the Time view a wider grid.
    </Note>
    <Note v-else-if="tablet">
      With room to spare, two months sit <b>side by side</b> (the desktop
      {{ rangeMode ? 'range-picker' : 'date-picker' }} pattern) instead of the phone's single vertical scroll.
      {{ rangeMode ? 'The range highlight flows continuously from one month into the next.' : 'Picking a day commits and closes.' }}
    </Note>
    <Note v-else-if="rangeMode">
      Months <b>stack in a vertical scroll</b> instead of side by side — the mobile pattern from Airbnb /
      Material / iOS. Each month keeps its own title, the weekday row stays <b>sticky</b> at the top,
      and the range highlight flows continuously across month boundaries. It opens at a <b>medium detent</b>
      and can be <b>dragged up to full height</b> to see more months at once; Apply stays pinned.
    </Note>
    <Note v-else>
      Months <b>stack in a vertical scroll</b> under one <b>sticky</b> weekday header — the same
      mobile pattern as DateRangeInput. It opens at a <b>medium detent</b> and can be
      <b>dragged up to full height</b> to scroll through more months; picking a day commits and closes.
    </Note>
    <PrototypeTapField :label="label" :placeholder="placeholder" :value="fieldValue" @click="show">
      <template #icon><FieldIcon kind="calendar" /></template>
    </PrototypeTapField>
  </PrototypeScreen>

  <PrototypeSheet :open="open" :snap-points="snapPoints" :title="label" @close="open = false">
    <template v-if="hasTime" #header-accessory>
      <SegmentedControl :value="segment" size="sm" label="Choose date or time" @change="segment = $event">
        <SegmentedControlItem value="date" label="Date" />
        <SegmentedControlItem value="time" label="Time" />
      </SegmentedControl>
    </template>
    <Calendar v-if="segment === 'date'" :mode="rangeMode ? 'range' : 'single'" :value="date" :range="range"
      :paged="tablet" :month-count="tablet ? 6 : 4" @select="pickDate" @range-change="range = $event" />
    <Grid v-else :columns="tablet ? 6 : 4" :gap="2" width="100%">
      <ToggleButton
        v-for="hour in times"
        :key="hour"
        size="sm"
        :label="hour"
        :is-pressed="time === hour"
        :xstyle="[
          {width: '100%', minHeight: '40px', backgroundColor: 'var(--color-background-muted)', borderRadius: 'var(--radius-element)'},
          time === hour ? {backgroundColor: 'var(--color-accent-muted)', boxShadow: 'var(--shadow-inset-selected)'} : undefined,
        ]"
        @pressed-change="time = hour">{{ hour }}</ToggleButton>
    </Grid>
    <template v-if="rangeMode || hasTime" #footer>
      <Button
        :label="rangeMode ? 'Apply' : 'Confirm'"
        variant="primary"
        :xstyle="{width: '100%'}"
        :is-disabled="!fieldValue"
        @click="open = false" />
    </template>
  </PrototypeSheet>
</template>
