<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAvatar, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
      <SAvatar src="/astryx-assets/DATA-Daniela-Gimenez.png" name="Daniela Gimenez" size="lg" />
      <SText type="supporting">Valid src</SText>
    </SStack>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
      <SAvatar src="/astryx-assets/does-not-exist-primary.jpg" fallback-src="/astryx-assets/DATA-Ami-Pena.png" name="Invalid User" size="lg" />
      <SText type="supporting">Invalid src, valid fallbackSrc</SText>
    </SStack>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
      <SAvatar src="/astryx-assets/does-not-exist-primary.jpg" fallback-src="/astryx-assets/does-not-exist-fallback.jpg" name="Test User" size="lg" />
      <SText type="supporting">Both invalid, has name</SText>
    </SStack>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
      <SAvatar src="/astryx-assets/does-not-exist-primary.jpg" size="lg" />
      <SText type="supporting">All invalid, no name</SText>
    </SStack>
  </SStack>
</template>
