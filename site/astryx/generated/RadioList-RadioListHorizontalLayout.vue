<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SRadio, SRadioGroup } from '../../../src'

const value = ref("md")

</script>

<template>
  <SRadioGroup label="Size" orientation="horizontal" v-model="value">
    <SRadio label="Small" value="sm" />
    <SRadio label="Medium" value="md" />
    <SRadio label="Large" value="lg" />
  </SRadioGroup>
</template>
