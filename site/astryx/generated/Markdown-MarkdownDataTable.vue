<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCenter, SMarkdown } from '../../../src'

</script>

<template>
  <SCenter width="100%" style="max-width: 450px">
    <SMarkdown :source="&quot;## Comparison Table\n\n| Feature | React | Vue | Svelte |\n|:--------|:-----:|:---:|-------:|\n| Virtual DOM | Yes | Yes | No |\n| Bundle Size | ~40KB | ~30KB | ~2KB |\n| TypeScript | Native | Plugin | Native |\n| Learning Curve | Medium | Easy | Easy |&quot;" />
  </SCenter>
</template>
