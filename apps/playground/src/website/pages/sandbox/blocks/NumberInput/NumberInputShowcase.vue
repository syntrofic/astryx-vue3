<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {NumberInput} from '@syntrofic/core';

const value = ref<number | null>(0);
const formatValue = (value: number) => `${value} items`;
</script>

<template>
  <div style="width: 300px">
    <NumberInput
      label="Quantity"
      placeholder="Enter quantity"
      v-model:value="value"
      :format-value="formatValue"
      has-number-steppers
    />
  </div>
</template>
