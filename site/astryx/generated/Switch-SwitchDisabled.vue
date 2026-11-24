<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SSwitch } from '../../../src'

const value = ref(false)

</script>

<template>
  <SSwitch label="Premium feature" description="Upgrade to enable this option" :disabled="true" v-model="value" />
</template>
