<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAspectRatio, SCenter } from '../../../src'

</script>

<template>
  <SCenter :width="300">
    <SAspectRatio :ratio="1" fit="cover">
      <img src="/astryx-assets/light-home-square-1.png" alt="1:1 square">
    </SAspectRatio>
  </SCenter>
</template>
