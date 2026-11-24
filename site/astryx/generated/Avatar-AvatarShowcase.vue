<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAvatar, SAvatarStatusDot, SStack } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" v-align="center" wrap="wrap">
    <SAvatar src="/astryx-assets/DATA-Ana-Thomas.png" name="Ana Thomas" size="xl">
      <template #status>
        <SAvatarStatusDot variant="success" label="Online" />
      </template>
    </SAvatar>
    <SAvatar src="/astryx-assets/DATA-Drew-Young.png" name="Drew Young" size="xl" />
    <SAvatar src="/astryx-assets/DATA-Jihoo-Song.png" name="Jihoo Song" size="xl" />
    <SAvatar src="/astryx-assets/DATA-Nam-Tran.png" name="Nam Tran" size="xl">
      <template #status>
        <SAvatarStatusDot variant="error" label="Busy" />
      </template>
    </SAvatar>
  </SStack>
</template>
