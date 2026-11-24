<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCodeBlock, SSyntaxTheme, githubLight } from '../../../src'

</script>

<template>
  <SSyntaxTheme :theme="githubLight">
    <SCodeBlock :code="&quot;const status = response.ok ? 'success' : 'error';\nconsole.log({status});&quot;" language="tsx" label="GitHub Light preset" />
  </SSyntaxTheme>
</template>
