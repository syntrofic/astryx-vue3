<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {NumberInput} from '@syntrofic/core';

const value = ref<number | null>(75);
</script>

<template>
  <div style="width: 300px">
    <NumberInput
      label="Progress"
      units="%"
      :min="0"
      :max="100"
      v-model:value="value"
      has-clear
    />
  </div>
</template>
