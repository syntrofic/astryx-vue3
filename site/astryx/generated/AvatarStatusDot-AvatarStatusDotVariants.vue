<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAvatar, SAvatarStatusDot, SStack } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" v-align="center" wrap="wrap">
    <SAvatar name="Ana Silva" size="xl">
      <template #status>
        <SAvatarStatusDot variant="success" label="Online" />
      </template>
    </SAvatar>
    <SAvatar name="Ben Okafor" size="xl">
      <template #status>
        <SAvatarStatusDot variant="neutral" label="Away" />
      </template>
    </SAvatar>
    <SAvatar name="Cleo Marsh" size="xl">
      <template #status>
        <SAvatarStatusDot variant="error" label="Do not disturb" />
      </template>
    </SAvatar>
  </SStack>
</template>
