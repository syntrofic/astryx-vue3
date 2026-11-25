<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Calendar, type ISODateString, Stack, Text, type DateRange} from '@syntrofic/core';

const value = ref<ISODateString | undefined>(undefined);
function change(next: ISODateString | DateRange) {
  if (typeof next === "string") value.value = next;
}
const isWeekday = (date: Date) => date.getDay() !== 0 && date.getDay() !== 6;
</script>

<template>
  <Stack direction="vertical" :gap="4" h-align="center">
    <Text type="supporting" color="secondary">{{ 'Jan 10 – Mar 20, weekdays only' }}</Text>
    <Calendar mode="single" :value="value" @change="change" min="2026-01-10" max="2026-03-20" :date-constraints="[isWeekday]" focus-date="2026-01-01" />
  </Stack>
</template>
