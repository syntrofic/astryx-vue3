<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SChatSource, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SText type="supporting" color="secondary">Sources</SText>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" style="flex-wrap: wrap">
      <SChatSource :source="{&quot;title&quot;:&quot;React Documentation&quot;,&quot;href&quot;:&quot;https://react.dev&quot;}" :number="1" variant="label" icon="template:code" />
      <SChatSource :source="{&quot;title&quot;:&quot;TypeScript Handbook&quot;,&quot;href&quot;:&quot;https://www.typescriptlang.org/docs/handbook/&quot;}" :number="2" variant="label" icon="template:book" />
      <SChatSource :source="{&quot;title&quot;:&quot;MDN Web Docs&quot;,&quot;href&quot;:&quot;https://developer.mozilla.org&quot;}" :number="3" variant="label" icon="template:globe" />
      <SChatSource :source="{&quot;title&quot;:&quot;W3C WAI-ARIA Specification&quot;,&quot;href&quot;:&quot;https://www.w3.org/TR/wai-aria/&quot;}" :number="4" variant="label" />
    </SStack>
  </SStack>
</template>
