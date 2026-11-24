<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { ref } from 'vue'
import { SCalendar } from '../../../src'
const value = ref()
</script>
<template><SCalendar v-model="value" mode="single" label="Choose a date" /></template>
