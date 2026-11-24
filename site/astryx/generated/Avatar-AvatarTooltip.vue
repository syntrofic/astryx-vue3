<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAvatar, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-5)">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SText type="supporting" color="secondary">Hover or focus to reveal each name</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" v-align="center" wrap="wrap">
        <SAvatar src="/astryx-assets/DATA-Ana-Thomas.png" name="Ana Thomas" size="xl" />
        <SAvatar src="/astryx-assets/DATA-Drew-Young.png" name="Drew Young" size="xl" />
        <SAvatar src="/astryx-assets/DATA-Jihoo-Song.png" name="Jihoo Song" size="xl" />
      </SStack>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SText type="supporting" color="secondary">Custom tooltip text</SText>
      <SAvatar src="/astryx-assets/DATA-Itai-Jordaan.png" name="Itai Jordaan" size="xl" tooltip="Itai Jordaan · Engineering Lead" />
    </SStack>
  </SStack>
</template>
