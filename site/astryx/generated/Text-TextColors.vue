<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SText type="body" color="primary">Primary — Default for headings and body text</SText>
    <SText type="body" color="secondary">Secondary — Supporting details and metadata</SText>
    <SText type="body" color="accent">Accent — Links, emphasis, and accent-colored text</SText>
    <SText type="body" color="disabled">Disabled — Unavailable or inactive content</SText>
    <SText type="body" color="placeholder">Placeholder — Empty field hints</SText>
  </SStack>
</template>
