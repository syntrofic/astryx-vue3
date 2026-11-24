<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAspectRatio, SCenter, SSkeleton } from '../../../src'

</script>

<template>
  <SCenter :width="600" max-width="100%">
    <SAspectRatio :ratio="1.7777777777777777">
      <SSkeleton width="100%" height="100%" />
    </SAspectRatio>
  </SCenter>
</template>
