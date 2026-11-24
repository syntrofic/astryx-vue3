<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SSwitch } from '../../../src'

const enabled = ref(true)

</script>

<template>
  <SSwitch label="Enable notifications" v-model="enabled" />
</template>
