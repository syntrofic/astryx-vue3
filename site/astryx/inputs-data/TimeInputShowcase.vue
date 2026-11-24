<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { ref } from 'vue'
import { STimeField } from '../../../src'
const value = ref()
</script>
<template><STimeField v-model="value" label="Start time" /></template>
