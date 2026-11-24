<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAvatar, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-6)" v-align="center">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" h-align="center">
      <SAvatar name="John Doe" size="lg" />
      <SText type="supporting" color="secondary">First + last</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" h-align="center">
      <SAvatar name="Alice" size="lg" />
      <SText type="supporting" color="secondary">Single name</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" h-align="center">
      <SAvatar name="Bob Smith Johnson" size="lg" />
      <SText type="supporting" color="secondary">Multi-word</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" h-align="center">
      <SAvatar name="Dr. Sarah Connor" size="lg" />
      <SText type="supporting" color="secondary">Prefixed</SText>
    </SStack>
  </SStack>
</template>
