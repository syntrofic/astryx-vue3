<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SHeading, SStack } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-6)">
    <div style="width: 300px; border: 1px solid var(--sy-astryx-color-border); padding: 12px">
      <SHeading :level="2" :max-lines="1">Very Long Heading That Will Be Truncated To One Line With Ellipsis</SHeading>
    </div>
    <div style="width: 300px; border: 1px solid var(--sy-astryx-color-border); padding: 12px">
      <SHeading :level="2" :max-lines="2">Very Long Heading That Will Be Truncated To Two Lines To Keep Card Layout Compact</SHeading>
    </div>
  </SStack>
</template>
