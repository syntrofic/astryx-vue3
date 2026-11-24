<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SChip, SStack } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-10)" h-align="center" wrap="wrap">
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
      <SChip label="Horizontal" />
      <SChip label="Horizontal" />
      <SChip label="Horizontal" />
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SChip label="Vertical" />
      <SChip label="Vertical" />
      <SChip label="Vertical" />
    </SStack>
  </SStack>
</template>
