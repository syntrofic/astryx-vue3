<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { ref } from 'vue'
import { SBaseTypeahead } from '../../../src'
const query = ref('')
const options = [{label:'React',value:'react',description:'UI library'},{label:'Remix',value:'remix',description:'Web framework'},{label:'Next.js',value:'next',description:'Web framework'}]
</script>
<template><SBaseTypeahead v-model="query" label="Search frameworks" :options="options" placeholder="Search frameworks…" /></template>
