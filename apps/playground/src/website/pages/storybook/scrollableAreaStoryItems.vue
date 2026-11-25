<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
defineProps<{count: number; rail: 'horizontal' | 'vertical'}>();
</script>

<template>
  <div :class="rail === 'horizontal' ? 'scroll-story-horizontal' : 'scroll-story-vertical'">
    <div v-for="item in count" :key="item" class="scroll-story-card">
      <p class="scroll-story-copy">{{ rail === 'horizontal' ? 'Project' : 'Activity' }} {{ item }}</p>
      <p v-if="rail === 'horizontal'" class="scroll-story-copy scroll-story-copy--supporting">Native scrolling content</p>
    </div>
  </div>
</template>
