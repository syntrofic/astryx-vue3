<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAvatar, SAvatarStatusDot, SStack } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" v-align="center" wrap="wrap">
    <SAvatar name="Online User" size="xl">
      <template #status>
        <SAvatarStatusDot variant="success" label="Online" />
      </template>
    </SAvatar>
    <SAvatar name="Away User" size="xl">
      <template #status>
        <SAvatarStatusDot variant="neutral" label="Away" />
      </template>
    </SAvatar>
    <SAvatar name="Busy User" size="xl">
      <template #status>
        <SAvatarStatusDot variant="error" label="Busy" />
      </template>
    </SAvatar>
  </SStack>
</template>
