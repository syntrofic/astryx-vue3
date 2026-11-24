<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SStack, SText, STimer } from '../../../src'

const startedAt = ref((Date.now() - 128000))

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SText type="supporting" color="secondary">Default</SText>
    <STimer :start-time="startedAt" />
    <SText type="supporting" color="secondary">Emphasized</SText>
    <STimer :start-time="startedAt" type="body" size="xl" color="primary" weight="semibold" />
  </SStack>
</template>
