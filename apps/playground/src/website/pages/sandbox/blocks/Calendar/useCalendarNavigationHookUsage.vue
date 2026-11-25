<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref, watchPostEffect} from 'vue';
import {Button, HStack, Text, VStack, useCalendarDays, useCalendarNavigation, type CalendarDay, type ISODateString} from '@syntrofic/core';
import CalendarHookTable from './CalendarHookTable.vue';

const focusDate = ref<ISODateString>('2026-06-01');
const {monthYearLabel, visibleCalendarMonths, navigateMonth, pendingFocus, clearPendingFocus} = useCalendarNavigation(() => ({
  focusDate: focusDate.value, onFocusDateChange: value => { focusDate.value = value; }, numberOfMonths: 1,
}));
const {weeks, dayNames} = useCalendarDays(() => ({
  ...visibleCalendarMonths.value[0]!, weekStartsOn: 0, hasVariableRowCount: true,
}));
const dayButtons = new Map<string, HTMLButtonElement>();
watchPostEffect(() => {
  void weeks.value;
  const el = pendingFocus.value && dayButtons.get(pendingFocus.value);
  if (el) {
    el.focus();
    clearPendingFocus();
  }
});
function attach(iso: string, el: unknown) {
  if (el) dayButtons.set(iso, el as HTMLButtonElement);
  else dayButtons.delete(iso);
}
function move(event: KeyboardEvent, day: CalendarDay) {
  if (day.isOutside || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
  event.preventDefault();
  const button = event.currentTarget as HTMLElement;
  const rtl = button.ownerDocument.defaultView?.getComputedStyle(button).direction === 'rtl';
  const delta = (event.key === 'ArrowRight') !== rtl ? 1 : -1;
  const inMonth = weeks.value.flat().filter(item => !item.isOutside);
  const next = inMonth[inMonth.findIndex(item => item.iso === day.iso) + delta];
  if (next) dayButtons.get(next.iso)?.focus();
  else navigateMonth(delta, day.iso, 1);
}
</script>

<template>
  <VStack :gap="3" style="width: 280px">
    <HStack :gap="2" v-align="center" h-align="between">
      <Button label="Previous" aria-label="Previous month" size="sm" variant="secondary" @click="navigateMonth(-1)" />
      <Text type="body" weight="bold">{{ monthYearLabel }}</Text>
      <Button label="Next" aria-label="Next month" size="sm" variant="secondary" @click="navigateMonth(1)" />
    </HStack>
    <CalendarHookTable :weeks="weeks" :day-names="dayNames">
      <template #default="{day}">
        <button type="button" :ref="el => attach(day.iso, el)" :disabled="day.isOutside"
          :aria-hidden="day.isOutside || undefined" :aria-label="day.isOutside ? undefined : `${monthYearLabel} ${day.dayNumber}`"
          :tabindex="day.isOutside ? -1 : 0" @keydown="move($event, day)">
          <Text type="body" :color="day.isOutside ? 'secondary' : 'primary'">{{ day.dayNumber }}</Text>
        </button>
      </template>
    </CalendarHookTable>
  </VStack>
</template>

<style scoped>
button { width: 32px; height: 32px; border-radius: 6px; border: none; background: transparent; cursor: pointer; }
button:disabled { opacity: 0.35; cursor: not-allowed; }
</style>
