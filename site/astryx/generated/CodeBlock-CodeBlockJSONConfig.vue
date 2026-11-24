<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCodeBlock } from '../../../src'

</script>

<template>
  <SCodeBlock :code="&quot;{\n  \&quot;name\&quot;: \&quot;@astryxdesign/core\&quot;,\n  \&quot;version\&quot;: \&quot;0.0.5\&quot;,\n  \&quot;dependencies\&quot;: {\n    \&quot;@astryxdesign/theme-neutral\&quot;: \&quot;^0.1.0\&quot;,\n    \&quot;react\&quot;: \&quot;^19.0.0\&quot;\n  },\n  \&quot;scripts\&quot;: {\n    \&quot;build\&quot;: \&quot;tsup\&quot;,\n    \&quot;test\&quot;: \&quot;vitest\&quot;\n  }\n}&quot;" language="json" label="package.json" :line-numbers="true" />
</template>
