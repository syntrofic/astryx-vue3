<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCenter, SMarkdown } from '../../../src'

</script>

<template>
  <SCenter :width="400" max-width="100%">
    <SMarkdown :source="&quot;# Markdown Demo\n\nRenders **markdown** with *design-system-consistent* styling.\n\n## Features\n\n- Headings mapped to the Astryx type scale\n- **Bold**, *italic*, and ~~strikethrough~~ text\n- [Links](https://example.com) with external detection\n\n&gt; Block quote indented text&quot;" />
  </SCenter>
</template>
