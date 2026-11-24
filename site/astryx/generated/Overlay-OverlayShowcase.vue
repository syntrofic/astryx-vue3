<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAspectRatio, SButton, SOverlay, SStack, SText, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SOverlay align="center">
    <SAspectRatio :ratio="1.7777777777777777" style="width: 520px; max-width: 100%; border-radius: 16px; overflow: clip">
      <img src="/astryx-assets/light-scene-horizontal-1.png" alt="Abstract landscape" style="width: 100%; height: 100%; object-fit: cover">
    </SAspectRatio>
    <template #overlay>
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" style="text-align: center">
        <SText type="supporting" weight="bold" color="inherit">Design system foundations</SText>
        <SButton label="Open gallery" variant="secondary" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: the gallery would open here&quot;})" />
      </SStack>
    </template>
  </SOverlay>
</template>
