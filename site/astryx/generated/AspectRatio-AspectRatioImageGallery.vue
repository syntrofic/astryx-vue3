<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAspectRatio, SCenter, SGrid } from '../../../src'

</script>

<template>
  <SCenter :width="600" max-width="100%">
    <SGrid :columns="3" gap="var(--sy-astryx-spacing-4)" width="100%">
      <SAspectRatio :ratio="1.3333333333333333" fit="cover">
        <img src="/astryx-assets/illustrative-horizontal-1.png" alt="Mountain landscape" style="border-radius: var(--sy-astryx-radius-element)">
      </SAspectRatio>
      <SAspectRatio :ratio="1.3333333333333333" fit="cover">
        <img src="/astryx-assets/illustrative-horizontal-1.png" alt="Ocean sunset" style="border-radius: var(--sy-astryx-radius-element)">
      </SAspectRatio>
      <SAspectRatio :ratio="1.3333333333333333" fit="cover">
        <img src="/astryx-assets/illustrative-horizontal-1.png" alt="Forest trail" style="border-radius: var(--sy-astryx-radius-element)">
      </SAspectRatio>
      <SAspectRatio :ratio="1.3333333333333333" fit="cover">
        <img src="/astryx-assets/illustrative-horizontal-1.png" alt="City skyline" style="border-radius: var(--sy-astryx-radius-element)">
      </SAspectRatio>
      <SAspectRatio :ratio="1.3333333333333333" fit="cover">
        <img src="/astryx-assets/illustrative-horizontal-1.png" alt="Desert dunes" style="border-radius: var(--sy-astryx-radius-element)">
      </SAspectRatio>
      <SAspectRatio :ratio="1.3333333333333333" fit="cover">
        <img src="/astryx-assets/illustrative-horizontal-1.png" alt="Snowy peaks" style="border-radius: var(--sy-astryx-radius-element)">
      </SAspectRatio>
    </SGrid>
  </SCenter>
</template>
