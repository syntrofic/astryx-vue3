<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SChatSource, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)" style="max-width: 560px">
    <SText type="body">React uses a virtual DOM to minimize expensive DOM operations<SChatSource :source="{&quot;title&quot;:&quot;React Documentation&quot;,&quot;href&quot;:&quot;https://react.dev&quot;}" :number="1" variant="number" />. This approach was inspired by earlier functional UI frameworks<SChatSource :source="{&quot;title&quot;:&quot;Elm Architecture&quot;,&quot;href&quot;:&quot;https://guide.elm-lang.org/architecture/&quot;}" :number="2" variant="number" />.</SText>
    <SText type="body">TypeScript adds static types to JavaScript for safer refactoring<SChatSource :source="{&quot;title&quot;:&quot;TypeScript Documentation&quot;,&quot;href&quot;:&quot;https://www.typescriptlang.org&quot;}" :number="3" variant="label" icon="template:book" />.</SText>
  </SStack>
</template>
