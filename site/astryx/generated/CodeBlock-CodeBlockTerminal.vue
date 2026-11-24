<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCodeBlock, SSyntaxTheme, githubDark } from '../../../src'

</script>

<template>
  <SSyntaxTheme :theme="githubDark">
    <SCodeBlock :code="&quot;$ astryx init --features agents\n[ok] AI agent docs: AGENTS.md created (Astryx 0.7.17)\n$ pnpm astryx component CodeBlock --dense&quot;" language="bash" :copyable="true" style="width: 100%; max-width: 480px" />
  </SSyntaxTheme>
</template>
