<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SSwitch } from '../../../src'

const value = ref(false)

</script>

<template>
  <SSwitch label="Dark mode" description="Switch to a darker color scheme." v-model="value" />
</template>
