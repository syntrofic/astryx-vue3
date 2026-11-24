<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBadge, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-8)" h-align="center" v-align="center">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" h-align="center">
      <SBadge tone="info" label="3" />
      <SText type="supporting" color="secondary">Messages</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" h-align="center">
      <SBadge tone="danger" label="99+" />
      <SText type="supporting" color="secondary">Alerts</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" h-align="center">
      <SBadge tone="success" label="12" />
      <SText type="supporting" color="secondary">Completed</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" h-align="center">
      <SBadge tone="warning" label="5" />
      <SText type="supporting" color="secondary">Pending</SText>
    </SStack>
  </SStack>
</template>
