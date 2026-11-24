<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SSpinner, SStack } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" v-align="center">
    <SSpinner size="sm" />
    <SSpinner size="md" />
    <SSpinner size="lg" />
    <SSpinner size="xl" />
  </SStack>
</template>
