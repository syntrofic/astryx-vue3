<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SClickableCard, SHeading, SStack, SText } from '../../../src'

</script>

<template>
  <SClickableCard label="Settings" href="#" :width="320">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SHeading :level="4">Settings</SHeading>
      <SText type="body" color="secondary">Click anywhere on this card to navigate. Nested buttons and links work independently.</SText>
    </SStack>
  </SClickableCard>
</template>
