<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCodeBlock, SSyntaxTheme, dracula } from '../../../src'

</script>

<template>
  <SSyntaxTheme :theme="dracula">
    <SCodeBlock :code="&quot;function greet(name: string) {\n  return `Hello, ${name}!`;\n}&quot;" language="tsx" label="Dracula preset" />
  </SSyntaxTheme>
</template>
