<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {NumberInput} from '@syntrofic/core';

const value = ref<number | null>(3);
</script>

<template>
  <div style="width: 300px">
    <NumberInput
      label="Team Size"
      placeholder="1–50"
      :min="1"
      :max="50"
      description="Number of people on the team"
      v-model:value="value"
    />
  </div>
</template>
