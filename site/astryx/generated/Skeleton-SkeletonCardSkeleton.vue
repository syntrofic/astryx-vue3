<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SSkeleton, SStack } from '../../../src'

</script>

<template>
  <SCard :width="320">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
        <SSkeleton :width="40" :height="40" radius="rounded" :index="0" />
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
          <SSkeleton :width="120" :height="14" :index="1" />
          <SSkeleton :width="80" :height="12" :index="2" />
        </SStack>
      </SStack>
      <SSkeleton width="100%" :height="14" :index="3" />
      <SSkeleton width="90%" :height="14" :index="4" />
      <SSkeleton width="75%" :height="14" :index="5" />
    </SStack>
  </SCard>
</template>
