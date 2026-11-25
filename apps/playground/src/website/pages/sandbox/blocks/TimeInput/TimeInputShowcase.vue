<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Stack, TimeInput, type ISOTimeString} from '@syntrofic/core';

const time = ref<ISOTimeString | undefined>(undefined);
</script>

<template>
  <Stack
    direction="vertical"
    width="100%"
    style="min-width: 240px; max-width: 400px">
    <TimeInput
      label="Time"
      placeholder="Select a time"
      v-model:value="time"
    />
  </Stack>
</template>
