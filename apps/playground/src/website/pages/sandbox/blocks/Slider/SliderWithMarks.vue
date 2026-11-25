<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Slider, type SliderValue} from '@syntrofic/core';

const value = ref<SliderValue>(50);
</script>

<template>
  <Slider
    :container-style="{width: '300px'}"
    label="Volume"
    v-model:value="value"
    :marks="[
      {value: 0, label: '0'},
      {value: 25, label: '25'},
      {value: 50, label: '50'},
      {value: 75, label: '75'},
      {value: 100, label: '100'},
    ]"
  />
</template>
