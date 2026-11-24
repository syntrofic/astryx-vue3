<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { ref } from 'vue'
import { SSlider } from '../../../src'
const value = ref(50)
</script>
<template><SSlider v-model="value" label="Volume" :min="0" :max="100" /></template>
