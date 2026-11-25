<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
withDefaults(defineProps<{
  kind: 'check' | 'chevron-right' | 'search' | 'calendar' | 'plus' | 'back';
  size?: number;
  color?: 'accent' | 'secondary';
}>(), {size: 16});
</script>

<template>
  <svg
    :width="size"
    :height="size"
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    :style="{color: color ? 'var(--color-icon-' + color + ')' : undefined, flexShrink: 0}">
    <polyline v-if="kind === 'check'" points="20 6 9 17 4 12" />
    <polyline v-else-if="kind === 'chevron-right'" points="9 18 15 12 9 6" />
    <template v-else-if="kind === 'search'">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </template>
    <template v-else-if="kind === 'calendar'">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </template>
    <template v-else-if="kind === 'plus'">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </template>
    <template v-else>
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </template>
  </svg>
</template>
