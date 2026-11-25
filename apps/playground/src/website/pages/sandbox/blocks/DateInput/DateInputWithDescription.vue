<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {DateInput, Stack, Text, type ISODateString} from '@syntrofic/core';

const value = ref<ISODateString | undefined>(undefined);
</script>

<template>
  <Stack
    direction="vertical"
    :gap="4"
    width="100%"
    style="min-width: 240px; max-width: 400px">
    <Text type="supporting" color="secondary">
      Helper text explains what the field expects
    </Text>
    <DateInput
      label="Start date"
      description="Your subscription begins on this date"
      placeholder="Select a start date"
      v-model:value="value"
    />
  </Stack>
</template>
