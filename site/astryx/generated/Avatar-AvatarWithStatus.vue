<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAvatar, SAvatarStatusDot, SStack } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" v-align="center" wrap="wrap">
    <SAvatar src="/astryx-assets/DATA-Itai-Jordaan.png" name="Itai Jordaan" size="xl">
      <template #status>
        <SAvatarStatusDot variant="success" label="Online" />
      </template>
    </SAvatar>
    <SAvatar src="/astryx-assets/DATA-Margot-Schroder.png" name="Margot Schroder" size="xl">
      <template #status>
        <SAvatarStatusDot variant="neutral" label="Offline" />
      </template>
    </SAvatar>
    <SAvatar src="/astryx-assets/DATA-Pablo-Morales.png" name="Pablo Morales" size="xl">
      <template #status>
        <SAvatarStatusDot variant="error" label="Busy" />
      </template>
    </SAvatar>
  </SStack>
</template>
