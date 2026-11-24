<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBadge, SStack } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
    <SBadge label="React" />
    <SBadge label="TypeScript" />
    <SBadge label="Node.js" />
  </SStack>
</template>
