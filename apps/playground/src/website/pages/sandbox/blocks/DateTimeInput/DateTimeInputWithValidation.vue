<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {DateTimeInput, Stack, type ISODateTimeString} from '@syntrofic/core';

const errorVal = ref<ISODateTimeString | undefined>('2026-01-25T09:00' as ISODateTimeString);
const warningVal = ref<ISODateTimeString | undefined>('2026-12-25T14:00' as ISODateTimeString);
const successVal = ref<ISODateTimeString | undefined>('2026-03-10T10:30' as ISODateTimeString);
</script>

<template>
  <Stack direction="vertical" :gap="4" class="date-time-validation-block">
    <DateTimeInput
      label="Meeting time"
      :value="errorVal"
      @update:value="errorVal = $event as ISODateTimeString | undefined"
      :status="{type: 'error', message: 'This time slot is already booked'}"
    />
    <DateTimeInput
      label="Preferred time"
      :value="warningVal"
      @update:value="warningVal = $event as ISODateTimeString | undefined"
      :status="{type: 'warning', message: 'This falls outside business hours'}"
    />
    <DateTimeInput
      label="Start time"
      :value="successVal"
      @update:value="successVal = $event as ISODateTimeString | undefined"
      :status="{type: 'success', message: 'Time confirmed'}"
    />
  </Stack>
</template>

<style scoped>
.date-time-validation-block { width: 100%; max-width: 100%; }
@media (min-width: 480px) {
  .date-time-validation-block { width: 400px; }
}
</style>
