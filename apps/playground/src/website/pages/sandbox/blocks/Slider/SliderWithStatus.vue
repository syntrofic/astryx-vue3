<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Slider, VStack, type SliderValue} from '@syntrofic/core';

const value1 = ref<SliderValue>(95);
const value2 = ref<SliderValue>(50);
const value3 = ref<SliderValue>(75);
</script>

<template>
  <div style="width: 300px">
    <VStack :gap="6">
      <Slider
        label="CPU Usage"
        v-model:value="value1"
        :status="{type: 'error', message: 'CPU usage is critically high'}"
      />
      <Slider
        label="Memory"
        v-model:value="value2"
        :status="{type: 'warning', message: 'Memory usage is moderate'}"
      />
      <Slider
        label="Disk"
        v-model:value="value3"
        :status="{type: 'success', message: 'Disk usage is healthy'}"
      />
    </VStack>
  </div>
</template>
