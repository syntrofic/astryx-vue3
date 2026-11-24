<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SSkeleton, SStack } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
    <SSkeleton :width="300" :height="16" :index="0" />
    <SSkeleton :width="280" :height="16" :index="1" />
    <SSkeleton :width="320" :height="16" :index="2" />
    <SSkeleton :width="260" :height="16" :index="3" />
    <SSkeleton :width="290" :height="16" :index="4" />
  </SStack>
</template>
