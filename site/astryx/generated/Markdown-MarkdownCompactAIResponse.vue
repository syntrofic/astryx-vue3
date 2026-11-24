<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCenter, SMarkdown } from '../../../src'

</script>

<template>
  <SCenter style="max-width: 450px">
    <SMarkdown density="compact" :heading-level-start="3" :source="&quot;## Design Tokens\n\nTokens are the **shared language** between design and code.\n\n```typescript\nconst tokens = {\n  primary: '#0066FF',\n  spacing: '8px',\n};\n```\n\n- **Composable** — small pieces\n- **Accessible** — built-in a11y\n\n&gt; Opinionated enough for consistency, *flexible* enough for edge cases.&quot;" />
  </SCenter>
</template>
