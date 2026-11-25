<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Stack, TimeInput, type ISOTimeString} from '@syntrofic/core';

const evening = ref<ISOTimeString | undefined>(undefined);
</script>

<template>
  <Stack direction="vertical" :gap="3">
    <TimeInput
      label="Dinner reservation"
      :min="'17:00' as ISOTimeString"
      :max="'22:00' as ISOTimeString"
      description="Evening seating: 5 PM – 10 PM"
      placeholder="Select reservation time"
      presentation="adaptive-bottom-sheet"
      v-model:value="evening"
      has-clear
    />
  </Stack>
</template>
