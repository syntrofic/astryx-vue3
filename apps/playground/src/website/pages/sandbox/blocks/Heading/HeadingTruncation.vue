<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {VStack} from '@syntrofic/core/Layout';
import {Heading} from '@syntrofic/core/Text';
</script>

<template>
  <VStack :gap="6">
    <div class="heading-truncation__example">
      <Heading :level="2" :max-lines="1">Very Long Heading That Will Be Truncated To One Line With Ellipsis</Heading>
    </div>
    <div class="heading-truncation__example">
      <Heading :level="2" :max-lines="2">Very Long Heading That Will Be Truncated To Two Lines To Keep Card Layout Compact</Heading>
    </div>
  </VStack>
</template>

<style scoped>
.heading-truncation__example { width: 300px; border: 1px solid var(--color-border); padding: 12px; }
</style>
