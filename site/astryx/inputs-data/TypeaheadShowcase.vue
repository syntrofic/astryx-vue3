<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { ref } from 'vue'
import { SAutocomplete } from '../../../src'
const value = ref()
const options = ['Apple','Banana','Cherry','Date','Elderberry'].map(x=>({label:x,value:x}))
</script>
<template><SAutocomplete v-model="value" label="Fruit" placeholder="Search fruits..." :options="options" /></template>
