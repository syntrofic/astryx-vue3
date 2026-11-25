<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Stack, Text, TimeInput, type ISOTimeString} from '@syntrofic/core';

const time24h = ref<ISOTimeString | undefined>('14:30' as ISOTimeString);
const timeSec = ref<ISOTimeString | undefined>('14:30:45' as ISOTimeString);
</script>

<template>
  <Stack direction="vertical" :gap="4">
    <Text type="supporting" color="secondary">
      Format variations for different contexts
    </Text>
    <Stack direction="vertical" :gap="3">
      <TimeInput
        label="24-hour"
        v-model:value="time24h"
        hour-format="24h"
      />
      <TimeInput
        label="With seconds"
        v-model:value="timeSec"
        has-seconds
      />
    </Stack>
  </Stack>
</template>
