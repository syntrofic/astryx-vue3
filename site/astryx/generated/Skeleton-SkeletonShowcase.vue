<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SSkeleton, SStack } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)" :width="300">
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" v-align="center">
      <SSkeleton :width="64" :height="64" radius="rounded" :index="0" />
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
        <SSkeleton :width="160" :height="20" :index="1" />
        <SSkeleton :width="80" :height="16" :index="2" />
      </SStack>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SSkeleton width="90%" :height="16" :index="3" />
      <SSkeleton width="100%" :height="16" :index="4" />
      <SSkeleton width="75%" :height="16" :index="5" />
    </SStack>
  </SStack>
</template>
