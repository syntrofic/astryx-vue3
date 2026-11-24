<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SStack, SText, STimestamp } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">Primary</SText>
      <STimestamp value="2026-02-19T17:00:00Z" format="date_time" color="primary" />
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">Secondary</SText>
      <STimestamp value="2026-02-19T17:00:00Z" format="date_time" color="secondary" />
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">Disabled</SText>
      <STimestamp value="2026-02-19T17:00:00Z" format="date_time" color="disabled" />
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">Accent</SText>
      <STimestamp value="2026-02-19T17:00:00Z" format="date_time" color="accent" />
    </SStack>
  </SStack>
</template>
