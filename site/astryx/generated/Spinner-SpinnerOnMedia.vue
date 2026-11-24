<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SSpinner, SStack } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" v-align="center">
    <SSpinner shade="default" />
    <div style="background-color: #1a1a2e; padding: 16px; border-radius: 8px">
      <SSpinner shade="onMedia" />
    </div>
  </SStack>
</template>
