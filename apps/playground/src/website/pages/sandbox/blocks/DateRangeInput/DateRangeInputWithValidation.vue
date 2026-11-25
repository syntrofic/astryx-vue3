<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {DateRangeInput, Stack, type DateRange} from '@syntrofic/core';

const errorRange = ref<DateRange | null>({
    start: '2026-01-01',
    end: '2026-01-31',
  });
const warningRange = ref<DateRange | null>({
    start: '2026-06-01',
    end: '2026-06-30',
  });
const successRange = ref<DateRange | null>({
    start: '2026-03-01',
    end: '2026-03-31',
  });
</script>

<template>
  <Stack direction="vertical" :gap="4" width="100%" style="max-width: 400px">
    <DateRangeInput
      label="Booking period"
      v-model:value="errorRange"
      :status="{type: 'error', message: 'Selected dates are no longer available'}"
    />
    <DateRangeInput
      label="Preferred period"
      v-model:value="warningRange"
      :status="{type: 'warning', message: 'High demand — limited availability'}"
    />
    <DateRangeInput
      label="Confirmed period"
      v-model:value="successRange"
      :status="{type: 'success', message: 'Dates confirmed and available'}"
    />
  </Stack>
</template>
