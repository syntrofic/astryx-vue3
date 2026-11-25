<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {computed, ref} from 'vue';
import {Button, HStack, Text, VStack, useCalendarConstraints, useCalendarDays, type CalendarDay} from '@syntrofic/core';
import CalendarHookTable from './CalendarHookTable.vue';

const checkIn = ref<CalendarDay['date'] | null>(null);
const checkOut = ref<CalendarDay['date'] | null>(null);
const isNotMonday = (date: Date) => date.getDay() !== 1;
const {isDateDisabled} = useCalendarConstraints(() => ({
  min: '2026-06-05', max: '2026-06-25', maxRangeSpan: 8,
  rangeAnchor: checkOut.value ? null : checkIn.value, dateConstraints: [isNotMonday],
}));
const {weeks, dayNames} = useCalendarDays({year: 2026, month: 6, weekStartsOn: 0, hasVariableRowCount: true});
const booking = computed(() => {
  if (!checkIn.value) return 'Pick a check-in date';
  if (!checkOut.value) return `Check-in: Jun ${checkIn.value.day} (pick check-out)`;
  return `Booked: Jun ${checkIn.value.day} – Jun ${checkOut.value.day}`;
});
function select(day: CalendarDay) {
  if (day.isOutside || isDateDisabled(day.date)) return;
  if (!checkIn.value || checkOut.value || day.date.day <= checkIn.value.day) {
    checkIn.value = day.date;
    checkOut.value = null;
  } else {
    checkOut.value = day.date;
  }
}
function reset() {
  checkIn.value = null;
  checkOut.value = null;
}
function isSelected(day: CalendarDay) {
  return [checkIn.value, checkOut.value].some(date => date?.day === day.date.day && date.month === day.date.month);
}
</script>

<template>
  <VStack :gap="3">
    <VStack :gap="1">
      <Text type="body" weight="bold">Hotel Booking — June 2026</Text>
      <Text type="supporting" color="secondary">Season: Jun 5 – Jun 25 · Max stay: 7 nights · Closed Mondays</Text>
    </VStack>
    <HStack :gap="2" v-align="center">
      <Text type="supporting">{{ booking }}</Text>
      <Button v-if="checkIn" label="Reset" size="sm" variant="secondary" @click="reset" />
    </HStack>
    <CalendarHookTable :weeks="weeks" :day-names="dayNames">
      <template #default="{day}">
        <button v-if="!day.isOutside" type="button" :disabled="isDateDisabled(day.date)"
          :aria-pressed="isSelected(day)" :aria-label="`June ${day.dayNumber}`" @click="select(day)"
          :style="{border: isSelected(day) ? '1px solid currentColor' : 'none'}">
          <Text type="body" :color="isDateDisabled(day.date) ? 'secondary' : 'primary'">{{ day.dayNumber }}</Text>
        </button>
      </template>
    </CalendarHookTable>
  </VStack>
</template>

<style scoped>
button { width: 32px; height: 32px; border-radius: 6px; background: transparent; cursor: pointer; }
button:disabled { opacity: 0.35; cursor: not-allowed; }
</style>
