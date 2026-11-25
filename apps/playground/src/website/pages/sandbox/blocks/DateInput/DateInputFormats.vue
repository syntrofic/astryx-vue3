<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {DateInput, Stack, Text, type ISODateString} from '@syntrofic/core';

const value = ref<ISODateString | undefined>('2026-03-21');
const format = (iso: ISODateString) => `Ship by ${iso}`;
</script>

<template>
  <Stack
    direction="vertical"
    :gap="4"
    width="100%"
    style="min-width: 240px; max-width: 400px">
    <Text type="supporting" color="secondary">
      The same committed date, displayed with different formats.
    </Text>
    <DateInput
      label="Short month (date)"
      v-model:value="value"
      format="date"
    />
    <DateInput
      label="Long month (date_long, default)"
      v-model:value="value"
      format="date_long"
    />
    <DateInput
      label="With weekday (date_weekday)"
      v-model:value="value"
      format="date_weekday"
    />
    <DateInput
      label="ISO 8601 (system_date)"
      v-model:value="value"
      format="system_date"
    />
    <DateInput
      label="Custom function"
      v-model:value="value"
      :format="format"
    />
  </Stack>
</template>
