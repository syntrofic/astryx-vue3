<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { ref } from 'vue'
import { SNumberField } from '../../../src'
const value = ref(0)
</script>
<template><SNumberField v-model="value" label="Quantity" placeholder="Enter quantity" :format-value="n => `${n} items`" /></template>
