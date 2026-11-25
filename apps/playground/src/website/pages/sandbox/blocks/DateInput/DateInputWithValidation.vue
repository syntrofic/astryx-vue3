<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {DateInput, Stack, type ISODateString} from '@syntrofic/core';

const errorVal = ref<ISODateString | undefined>('2026-01-25');
const warningVal = ref<ISODateString | undefined>('2026-12-25');
const successVal = ref<ISODateString | undefined>('2026-03-10');
</script>

<template>
  <Stack
    direction="vertical"
    :gap="4"
    width="100%"
    style="min-width: 240px; max-width: 400px">
    <DateInput
      label="Event date"
      v-model:value="errorVal"
      :status="{type: 'error', message: 'This date is already booked'}"
    />
    <DateInput
      label="Preferred date"
      v-model:value="warningVal"
      :status="{type: 'warning', message: 'This date falls on a holiday'}"
    />
    <DateInput
      label="Start date"
      v-model:value="successVal"
      :status="{type: 'success', message: 'Date confirmed'}"
    />
  </Stack>
</template>
