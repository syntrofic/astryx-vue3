<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SText } from '../../../src'

</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 16px; max-width: 400px">
    <div>
      <SText type="label" display="block">Wrap (default)</SText>
      <div style="border: 1px solid var(--sy-astryx-color-border); padding: 8px; width: 200px">
        <SText type="body" text-wrap="wrap">This text wraps normally at word boundaries when it reaches the edge.</SText>
      </div>
    </div>
    <div>
      <SText type="label" display="block">Nowrap</SText>
      <div style="border: 1px solid var(--sy-astryx-color-border); padding: 8px; width: 200px; overflow: hidden">
        <SText type="body" text-wrap="nowrap">This text does not wrap and will overflow its container.</SText>
      </div>
    </div>
    <div>
      <SText type="label" display="block">Balance</SText>
      <div style="border: 1px solid var(--sy-astryx-color-border); padding: 8px; width: 200px">
        <SText type="body" text-wrap="balance">This text is balanced for better visual appearance across lines.</SText>
      </div>
    </div>
    <div>
      <SText type="label" display="block">Pretty</SText>
      <div style="border: 1px solid var(--sy-astryx-color-border); padding: 8px; width: 200px">
        <SText type="body" text-wrap="pretty">This text uses pretty wrap to avoid orphans at the end of paragraphs.</SText>
      </div>
    </div>
  </div>
</template>
