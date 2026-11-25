<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Calendar, type ISODateString, Stack, Text, type DateRange} from '@syntrofic/core';

const value = ref<ISODateString | undefined>('2026-01-15');
function change(next: ISODateString | DateRange) {
  if (typeof next === "string") value.value = next;
}
</script>

<template>
  <Stack direction="vertical" :gap="4" h-align="center">
    <Text type="supporting" color="secondary">{{ value ? `Selected: ${value}` : 'Pick a date' }}</Text>
    <Calendar mode="single" :value="value" @change="change" focus-date="2026-01-01" />
  </Stack>
</template>
