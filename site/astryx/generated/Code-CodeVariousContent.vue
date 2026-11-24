<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCode, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SText type="body">Variable: <SCode>const count = 0</SCode></SText>
    <SText type="body">Terminal: <SCode>yarn build --watch</SCode></SText>
    <SText type="body">CSS property: <SCode>border-radius: 8px</SCode></SText>
    <SText type="body">File path: <SCode>packages/core/src/CodeBlock/Code.tsx</SCode></SText>
    <SText type="body">Keyboard shortcut: <SCode>Ctrl+Shift+P</SCode></SText>
  </SStack>
</template>
