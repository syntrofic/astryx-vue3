<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAspectRatio, SCenter } from '../../../src'

</script>

<template>
  <SCenter :width="300">
    <SAspectRatio :ratio="1" shape="ellipse" fit="cover">
      <img src="/astryx-assets/light-home-square-1.png" alt="Circular image">
    </SAspectRatio>
  </SCenter>
</template>
