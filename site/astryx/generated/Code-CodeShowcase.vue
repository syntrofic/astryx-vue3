<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCode, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SText type="body">Run <SCode>npm install @astryxdesign/core</SCode> to add the package.</SText>
    <SText type="body">Use the <SCode>variant</SCode> prop to switch between <SCode>primary</SCode>, <SCode>secondary</SCode>, and <SCode>ghost</SCode> styles.</SText>
  </SStack>
</template>
