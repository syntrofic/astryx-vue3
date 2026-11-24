<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAspectRatio, SCenter } from '../../../src'

</script>

<template>
  <SCenter :width="600" max-width="100%">
    <SAspectRatio :ratio="1.7777777777777777" fit="cover">
      <img src="/astryx-assets/light-scene-horizontal-1.png" alt="16:9 widescreen">
    </SAspectRatio>
  </SCenter>
</template>
