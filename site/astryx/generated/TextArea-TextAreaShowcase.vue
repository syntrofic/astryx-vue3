<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { STextArea } from '../../../src'

const value = ref("")

</script>

<template>
  <div style="width: 400px; max-width: 100%">
    <STextArea label="Description" placeholder="Enter a description..." v-model="value" />
  </div>
</template>
