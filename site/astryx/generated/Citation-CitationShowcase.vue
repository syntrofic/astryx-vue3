<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SChatSource, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-6)">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SText type="supporting" color="secondary">Label variant</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" style="flex-wrap: wrap">
        <SChatSource :source="{&quot;title&quot;:&quot;React Documentation&quot;,&quot;href&quot;:&quot;https://react.dev&quot;}" :number="1" variant="label" />
        <SChatSource :source="{&quot;title&quot;:&quot;GitHub&quot;,&quot;href&quot;:&quot;https://github.com&quot;}" :number="2" variant="label" icon="template:code" />
        <SChatSource :source="{&quot;title&quot;:&quot;Internal reference&quot;}" :number="3" variant="label" />
      </SStack>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SText type="supporting" color="secondary">Number variant</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)">
        <SChatSource :source="{&quot;title&quot;:&quot;TypeScript Handbook&quot;,&quot;href&quot;:&quot;https://typescriptlang.org&quot;}" :number="1" variant="number" />
        <SChatSource :source="{&quot;title&quot;:&quot;MDN Web Docs&quot;,&quot;href&quot;:&quot;https://developer.mozilla.org&quot;}" :number="2" variant="number" />
        <SChatSource :source="{&quot;title&quot;:&quot;W3C Specification&quot;}" :number="3" variant="number" />
      </SStack>
    </SStack>
  </SStack>
</template>
