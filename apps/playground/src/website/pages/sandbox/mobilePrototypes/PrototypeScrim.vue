<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox 0.7.17 (MIT).
withDefaults(defineProps<{shown: boolean; opacity?: number; animate?: boolean; transparent?: boolean}>(), {opacity: 1, animate: true});
defineEmits<{click: []}>();
</script>

<template>
  <div class="prototype-scrim" aria-hidden="true" :style="{opacity: shown ? opacity : 0, transition: animate ? 'opacity .28s ease' : 'none', background: transparent ? 'transparent' : undefined}" @click="$emit('click')" />
</template>

<style scoped>
.prototype-scrim { position: absolute; inset: 0; background: var(--color-overlay); z-index: 10; }
</style>
