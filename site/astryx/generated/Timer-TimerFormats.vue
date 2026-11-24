<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SStack, SText, STimer } from '../../../src'

const startedAt = ref((Date.now() - 3753000))

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
      <SText type="supporting" color="secondary">Elapsed</SText>
      <STimer :start-time="startedAt" type="body" color="primary" />
    </SStack>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
      <SText type="supporting" color="secondary">Clock</SText>
      <STimer format="clock" :start-time="startedAt" type="body" color="primary" />
    </SStack>
  </SStack>
</template>
