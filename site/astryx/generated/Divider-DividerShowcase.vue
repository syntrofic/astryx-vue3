<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SSeparator, SStack } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)" style="width: 500px; max-width: 100%">
    <SSeparator tone="subtle" />
    <SSeparator tone="strong" />
    <SSeparator label="or" />
  </SStack>
</template>
