<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SStack, SText, STimer } from '../../../src'

const startedAt = ref((Date.now() - 3753000))

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
    <SText type="large" color="primary" weight="semibold">Processing</SText>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-6)" v-align="center">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SText type="supporting" color="secondary">Elapsed</SText>
        <STimer :start-time="startedAt" type="body" size="xl" color="primary" weight="semibold" />
      </SStack>
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SText type="supporting" color="secondary">Clock</SText>
        <STimer format="clock" :start-time="startedAt" type="body" size="xl" color="primary" weight="semibold" />
      </SStack>
    </SStack>
  </SStack>
</template>
