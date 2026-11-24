<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCenter, SHeading, SStack, SText } from '../../../src'

</script>

<template>
  <SCenter mode="both" width="100%" :height="240">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" h-align="center">
      <SHeading :level="4">Centered content</SHeading>
      <SText type="body" color="secondary">Horizontally and vertically aligned.</SText>
    </SStack>
  </SCenter>
</template>
