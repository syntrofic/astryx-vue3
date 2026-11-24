<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SStack, SStatusDot } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
    <SStatusDot tone="success" label="Live" :pulse="true" />
    <SStatusDot tone="warning" label="Processing" :pulse="true" />
    <SStatusDot tone="danger" label="Error" :pulse="true" />
    <SStatusDot tone="accent" label="Processing" :pulse="true" />
    <SStatusDot tone="neutral" label="Error" :pulse="true" />
  </SStack>
</template>
