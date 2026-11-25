<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {DateTimeInput, Stack, type ISODateTimeString} from '@syntrofic/core';

const dateTime = ref<ISODateTimeString | undefined>(undefined);
</script>

<template>
  <Stack
    direction="vertical"
    width="100%"
    style="min-width: 240px; max-width: 400px">
    <DateTimeInput
      label="Meeting time"
      placeholder="Select a date"
      :value="dateTime"
      @update:value="dateTime = $event as ISODateTimeString | undefined"
      has-clear
    />
  </Stack>
</template>
