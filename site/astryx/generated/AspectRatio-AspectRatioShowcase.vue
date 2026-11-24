<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAspectRatio, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" v-align="start">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" h-align="center">
      <SAspectRatio :ratio="1" fit="cover" style="height: 120px; width: auto; border-radius: var(--sy-astryx-radius-container)">
        <img src="/astryx-assets/light-home-square-1.png" alt="1:1 square">
      </SAspectRatio>
      <SText type="supporting" color="secondary">1 : 1</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" h-align="center">
      <SAspectRatio :ratio="1.3333333333333333" fit="cover" style="height: 120px; width: auto; border-radius: var(--sy-astryx-radius-container)">
        <img src="/astryx-assets/illustrative-horizontal-1.png" alt="4:3 standard">
      </SAspectRatio>
      <SText type="supporting" color="secondary">4 : 3</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" h-align="center">
      <SAspectRatio :ratio="1.7777777777777777" fit="cover" style="height: 120px; width: auto; border-radius: var(--sy-astryx-radius-container)">
        <img src="/astryx-assets/light-scene-horizontal-1.png" alt="16:9 widescreen">
      </SAspectRatio>
      <SText type="supporting" color="secondary">16 : 9</SText>
    </SStack>
  </SStack>
</template>
