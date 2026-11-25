<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {DateInput, Stack, Text, type ISODateString} from '@syntrofic/core';

const value = ref<ISODateString | undefined>('2026-04-06');
</script>

<template>
  <Stack
    direction="vertical"
    :gap="4"
    width="100%"
    style="min-width: 240px; max-width: 400px">
    <Text type="supporting" color="secondary">
      {{ value ? `Selected: ${value}` : 'No date selected' }}
    </Text>
    <DateInput
      label="Event date"
      description="Pick a date for your event"
      placeholder="Select a date"
      v-model:value="value"
      has-clear
    />
  </Stack>
</template>
