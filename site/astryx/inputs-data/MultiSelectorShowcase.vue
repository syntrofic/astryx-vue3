<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { ref } from 'vue'
import { SSelect } from '../../../src'
const value = ref([])
const options = ['Name','Email','Role','Status','Created'].map(x=>({label:x,value:x}))
</script>
<template><SSelect v-model="value" label="Columns" :options="options" multiple placeholder="Select columns..." /></template>
