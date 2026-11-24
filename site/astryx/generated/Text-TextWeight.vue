<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SText type="body" weight="normal" display="block">Normal</SText>
    <SText type="body" weight="medium" display="block">Medium</SText>
    <SText type="body" weight="semibold" display="block">Semibold</SText>
    <SText type="body" weight="bold" display="block">Bold</SText>
  </SStack>
</template>
