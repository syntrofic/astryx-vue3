<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {NumberInput} from '@syntrofic/core';

const value = ref<number | null>(50);
</script>

<template>
  <div style="width: 300px">
    <NumberInput
      label="Discount"
      placeholder="Enter discount"
      :min="0"
      :max="100"
      units="%"
      v-model:value="value"
    />
  </div>
</template>
