<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { ref } from 'vue'
import { SPagination } from '../../../src'
const page = ref(3)
</script>
<template><SPagination v-model="page" label="Pages pagination" :total-pages="8" variant="pages" /></template>
