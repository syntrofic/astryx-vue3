<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {DateRangeInput, Stack, Text, type DateRange, type ISODateString} from '@syntrofic/core';

function daysAgo(n: number): ISODateString {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10) as ISODateString;
}

function today(): ISODateString {
  return new Date().toISOString().slice(0, 10) as ISODateString;
}

const presets = [
  {label: 'Last 7 days', getRange: () => ({start: daysAgo(7), end: today()})},
  {label: 'Last 14 days', getRange: () => ({start: daysAgo(14), end: today()})},
  {label: 'Last 30 days', getRange: () => ({start: daysAgo(30), end: today()})},
  {label: 'Last 90 days', getRange: () => ({start: daysAgo(90), end: today()})},
];
const range = ref<DateRange | null>(null);
</script>

<template>
  <Stack direction="vertical" :gap="4" width="100%" style="max-width: 400px">
    <Text type="supporting" color="secondary">
      {{ range ? `${range.start} → ${range.end}` : 'No range selected' }}
    </Text>
    <DateRangeInput
      label="Report period"
      description="Use a preset or pick a custom range"
      v-model:value="range"
      :presets="presets"
    />
  </Stack>
</template>
