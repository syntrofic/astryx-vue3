<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SText } from '../../../src'

</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 16px; max-width: 300px">
    <div>
      <SText type="supporting" color="secondary" display="block">1 line</SText>
      <div style="border: 1px solid var(--sy-astryx-color-border); padding: 8px">
        <SText type="body" :max-lines="1">The design system provides a consistent set of typography tokens, spacing scales, and color palettes that ensure every surface in the product feels cohesive regardless of which team built it.</SText>
      </div>
    </div>
    <div>
      <SText type="supporting" color="secondary" display="block">2 lines</SText>
      <div style="border: 1px solid var(--sy-astryx-color-border); padding: 8px">
        <SText type="body" :max-lines="2">The design system provides a consistent set of typography tokens, spacing scales, and color palettes that ensure every surface in the product feels cohesive regardless of which team built it.</SText>
      </div>
    </div>
    <div>
      <SText type="supporting" color="secondary" display="block">3 lines</SText>
      <div style="border: 1px solid var(--sy-astryx-color-border); padding: 8px">
        <SText type="body" :max-lines="3">The design system provides a consistent set of typography tokens, spacing scales, and color palettes that ensure every surface in the product feels cohesive regardless of which team built it.</SText>
      </div>
    </div>
  </div>
</template>
