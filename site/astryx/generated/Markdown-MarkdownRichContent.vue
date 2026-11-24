<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCenter, SMarkdown } from '../../../src'

</script>

<template>
  <SCenter width="100%" style="max-width: 450px">
    <SMarkdown :source="&quot;# Markdown Demo\n\nRenders **markdown** with *Astryx* styling.\n\n## Features\n\n- **Bold**, *italic*, `code`\n- [Links](https://example.com)\n\n```typescript\ninterface User {name: string;}\n```\n\n- [x] Parser\n- [ ] Stories&quot;" />
  </SCenter>
</template>
