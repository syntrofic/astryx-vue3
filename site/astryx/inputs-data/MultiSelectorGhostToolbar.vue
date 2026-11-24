<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { ref } from 'vue'
import { SSelect, SToolbar } from '../../../src'
const value=ref([])
const options=['Design','Engineering','Operations'].map(x=>({label:x,value:x}))
</script>
<template><SToolbar label="Team filters"><template #start><SSelect v-model="value" label="Teams" :options="options" multiple variant="ghost" /></template></SToolbar></template>
