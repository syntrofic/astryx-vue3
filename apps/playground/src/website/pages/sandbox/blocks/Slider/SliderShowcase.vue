<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Slider, type SliderValue} from '@syntrofic/core';

const value = ref<SliderValue>(50);
</script>

<template>
  <Slider
    label="Volume"
    v-model:value="value"
    :container-style="{width: '300px'}"
  />
</template>
