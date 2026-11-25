<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Slider, type SliderValue} from '@syntrofic/core';

const value = ref<SliderValue>(72);
const formatValue = (value: number) => `${value}°F`;
</script>

<template>
  <Slider
    :container-style="{width: '300px'}"
    label="Temperature"
    v-model:value="value"
    value-display="text"
    :min="60"
    :max="90"
    :step="1"
    :format-value="formatValue"
  />
</template>
