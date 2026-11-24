<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SProgressBar, SStack } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)" width="100%" style="max-width: 300px">
    <SProgressBar :show-value="true" :value="60" label="Accent" tone="accent" />
    <SProgressBar :show-value="true" :value="80" label="Positive" tone="success" />
    <SProgressBar :show-value="true" :value="50" label="Warning" tone="warning" />
    <SProgressBar :show-value="true" :value="92" label="Negative" tone="danger" />
    <SProgressBar :show-value="true" :value="35" label="Neutral" tone="neutral" />
  </SStack>
</template>
