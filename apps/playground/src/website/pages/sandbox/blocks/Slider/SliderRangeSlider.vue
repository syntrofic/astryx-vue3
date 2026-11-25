<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Slider, type SliderValue} from '@syntrofic/core';

const value = ref<SliderValue>([20, 80]);
</script>

<template>
  <Slider
    label="Price range"
    v-model:value="value"
    :container-style="{width: '300px'}"
  />
</template>
