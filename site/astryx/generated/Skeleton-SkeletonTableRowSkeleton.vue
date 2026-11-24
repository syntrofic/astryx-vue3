<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SSkeleton, SStack } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" v-align="center">
      <SSkeleton :width="50" :height="16" :index="0" />
      <SSkeleton :width="180" :height="16" :index="1" />
      <SSkeleton :width="100" :height="16" :index="2" />
      <SSkeleton :width="80" :height="16" :index="3" />
    </SStack>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" v-align="center">
      <SSkeleton :width="50" :height="16" :index="4" />
      <SSkeleton :width="180" :height="16" :index="5" />
      <SSkeleton :width="100" :height="16" :index="6" />
      <SSkeleton :width="80" :height="16" :index="7" />
    </SStack>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" v-align="center">
      <SSkeleton :width="50" :height="16" :index="8" />
      <SSkeleton :width="180" :height="16" :index="9" />
      <SSkeleton :width="100" :height="16" :index="10" />
      <SSkeleton :width="80" :height="16" :index="11" />
    </SStack>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" v-align="center">
      <SSkeleton :width="50" :height="16" :index="12" />
      <SSkeleton :width="180" :height="16" :index="13" />
      <SSkeleton :width="100" :height="16" :index="14" />
      <SSkeleton :width="80" :height="16" :index="15" />
    </SStack>
  </SStack>
</template>
