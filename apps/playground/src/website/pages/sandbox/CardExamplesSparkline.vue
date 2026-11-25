<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
defineProps<{values: number[]}>();
</script>

<template>
  <div class="card-examples__sparkline" aria-hidden="true">
    <span v-for="(value, index) in values" :key="index" :style="{height: `${value}px`}" />
  </div>
</template>
