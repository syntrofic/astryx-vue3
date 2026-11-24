<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SStack, SStatusDot, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
      <SStatusDot tone="success" label="Online" />
      <SText type="body">Online</SText>
    </SStack>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
      <SStatusDot tone="warning" label="Away" />
      <SText type="body">Away</SText>
    </SStack>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
      <SStatusDot tone="danger" label="Offline" />
      <SText type="body">Offline</SText>
    </SStack>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
      <SStatusDot tone="neutral" label="Unknown" />
      <SText type="body">Unknown</SText>
    </SStack>
  </SStack>
</template>
