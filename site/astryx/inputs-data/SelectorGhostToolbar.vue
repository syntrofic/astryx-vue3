<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { ref } from 'vue'
import { SSelect, SToolbar } from '../../../src'
const value=ref()
const options=['All items','Assigned to me','Recently updated'].map(x=>({label:x,value:x}))
</script>
<template><SToolbar label="View filters"><template #start><SSelect v-model="value" label="View filter" :options="options" variant="ghost" /></template></SToolbar></template>
