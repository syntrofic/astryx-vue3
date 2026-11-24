<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBadge, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-6)" width="100%" style="max-width: 400px">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SText type="supporting" color="secondary">HAlign: start</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)">
        <SBadge label="React" />
        <SBadge label="TypeScript" />
        <SBadge label="Node.js" />
      </SStack>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SText type="supporting" color="secondary">HAlign: center</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" h-align="center">
        <SBadge label="Design" />
        <SBadge label="Engineering" />
        <SBadge label="Product" />
      </SStack>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SText type="supporting" color="secondary">HAlign: between</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" h-align="between">
        <SBadge label="Start" />
        <SBadge label="Middle" />
        <SBadge label="End" />
      </SStack>
    </SStack>
  </SStack>
</template>
