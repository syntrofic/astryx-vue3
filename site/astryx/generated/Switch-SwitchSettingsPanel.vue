<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SCard, SStack, SSwitch } from '../../../src'

const notifications = ref(false)
const darkMode = ref(true)
const autoSave = ref(false)

</script>

<template>
  <SCard width="100%" style="max-width: 300px">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
      <SSwitch label="Enable notifications" label-position="start" label-spacing="spread" v-model="notifications" />
      <SSwitch label="Dark mode" label-position="start" label-spacing="spread" v-model="darkMode" />
      <SSwitch label="Auto-save" label-position="start" label-spacing="spread" v-model="autoSave" />
    </SStack>
  </SCard>
</template>
