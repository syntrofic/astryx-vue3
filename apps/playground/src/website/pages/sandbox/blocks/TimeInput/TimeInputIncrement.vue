<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Stack, TimeInput, type ISOTimeString} from '@syntrofic/core';

const slot = ref<ISOTimeString | undefined>('09:00' as ISOTimeString);
</script>

<template>
  <Stack direction="vertical" :gap="3">
    <TimeInput
      label="Appointment slot"
      :increment="15"
      description="Use arrow keys to change by 15 minutes"
      v-model:value="slot"
      has-clear
    />
  </Stack>
</template>
