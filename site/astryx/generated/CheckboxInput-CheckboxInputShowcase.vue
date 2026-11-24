<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SCheckbox, SStack } from '../../../src'

const notifications = ref(true)
const marketing = ref(false)

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
    <SCheckbox label="Checked" v-model="notifications" />
    <SCheckbox label="Unchecked" v-model="marketing" />
  </SStack>
</template>
