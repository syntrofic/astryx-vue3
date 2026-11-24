<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { ref } from 'vue'
import { SSelect } from '../../../src'
const value = ref()
const options = ['Apple','Banana','Orange','Mango','Pineapple'].map(x=>({label:x,value:x}))
</script>
<template><SSelect v-model="value" label="Fruit" :options="options" placeholder="Select a fruit..." /></template>
