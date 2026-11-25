<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {DateInput, Stack, type ISODateString} from '@syntrofic/core';

const date = ref<ISODateString | undefined>(undefined);
</script>

<template>
  <Stack
    direction="vertical"
    width="100%"
    style="min-width: 240px; max-width: 400px">
    <DateInput
      label="Start date"
      placeholder="Select a date"
      v-model:value="date"
      has-clear
    />
  </Stack>
</template>
