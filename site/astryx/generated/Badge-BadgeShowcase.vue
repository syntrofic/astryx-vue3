<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBadge, SStack } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)" h-align="center">
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" wrap="wrap">
      <SBadge label="Neutral" tone="neutral" />
      <SBadge label="Info" tone="info" />
      <SBadge label="Success" tone="success" />
      <SBadge label="Warning" tone="warning" />
      <SBadge label="Error" tone="danger" />
    </SStack>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" wrap="wrap">
      <SBadge label="Blue" tone="blue" />
      <SBadge label="Purple" tone="purple" />
      <SBadge label="Pink" tone="pink" />
      <SBadge label="Teal" tone="teal" />
      <SBadge label="Orange" tone="orange" />
    </SStack>
  </SStack>
</template>
