<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SStack, SStatusDot } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
    <SStatusDot tone="success" label="Positive" />
    <SStatusDot tone="warning" label="Warning" />
    <SStatusDot tone="danger" label="Negative" />
    <SStatusDot tone="accent" label="Info" />
    <SStatusDot tone="neutral" label="Neutral" />
  </SStack>
</template>
