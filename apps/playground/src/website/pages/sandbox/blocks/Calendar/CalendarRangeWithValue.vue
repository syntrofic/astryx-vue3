<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Calendar, type DateRange, Stack, Text, type ISODateString} from '@syntrofic/core';

const value = ref<DateRange | undefined>({start: '2026-01-10', end: '2026-01-20'});
function change(next: ISODateString | DateRange) {
  if (typeof next !== "string") value.value = next;
}
</script>

<template>
  <Stack direction="vertical" :gap="4" h-align="center">
    <Text type="supporting" color="secondary">{{ value?.start && value.end ? `${value.start} → ${value.end}` : 'Pick a start and end date' }}</Text>
    <Calendar mode="range" :value="value" @change="change" focus-date="2026-01-01" />
  </Stack>
</template>
