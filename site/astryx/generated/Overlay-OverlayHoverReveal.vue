<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAspectRatio, SButton, SOverlay, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SOverlay show-on="hover" align="center">
    <SAspectRatio :ratio="1.7777777777777777" style="width: 420px; max-width: 100%; border-radius: 12px; overflow: clip">
      <img src="/astryx-assets/light-working-horizontal-1.png" alt="Workspace preview" style="width: 100%; height: 100%; object-fit: cover">
    </SAspectRatio>
    <template #overlay>
      <SButton label="Quick view" variant="secondary" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: a quick view of the workspace would open here&quot;})" />
    </template>
  </SOverlay>
</template>
