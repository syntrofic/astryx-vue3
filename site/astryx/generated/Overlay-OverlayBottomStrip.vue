<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAspectRatio, SBadge, SOverlay, SStack, SText } from '../../../src'

</script>

<template>
  <SOverlay position="bottom" align="start">
    <SAspectRatio :ratio="1.7777777777777777" style="width: 420px; max-width: 100%; border-radius: 12px; overflow: clip">
      <img src="/astryx-assets/illustrative-horizontal-1.png" alt="Product highlight preview" style="width: 100%; height: 100%; object-fit: cover">
    </SAspectRatio>
    <template #overlay>
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SBadge label="New" tone="green" />
        <SText type="body" weight="bold" color="inherit">Weekly product highlights</SText>
        <SText type="supporting" color="inherit">12 updates across templates and tokens</SText>
      </SStack>
    </template>
  </SOverlay>
</template>
