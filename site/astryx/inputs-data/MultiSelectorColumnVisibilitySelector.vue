<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { ref } from 'vue'
import { SSelect } from '../../../src'
const value=ref(['Name','Email'])
const options=['Name','Email','Role','Status','Created'].map(x=>({label:x,value:x}))
</script>
<template><SSelect v-model="value" label="Visible columns" :options="options" multiple searchable select-all /></template>
