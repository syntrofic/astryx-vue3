<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
    <SText type="body">Body: The bulk of content</SText>
    <SText type="large">Large: Emphasized content</SText>
    <SText type="label">Label: Form and chart labels</SText>
    <SText type="supporting">Supporting: Helper text</SText>
    <SText type="code">Code: const x = 42;</SText>
  </SStack>
</template>
