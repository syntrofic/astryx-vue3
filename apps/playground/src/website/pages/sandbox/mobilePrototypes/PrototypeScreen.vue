<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox 0.7.17 (MIT).
import {Heading} from '@syntrofic/core/Text';
withDefaults(defineProps<{title?: string; padded?: boolean}>(), {padded: true});
</script>

<template>
  <div class="prototype-screen">
    <div v-if="title != null" class="prototype-screen__title"><Heading :level="2">{{ title }}</Heading></div>
    <div class="prototype-screen__body" :class="{'prototype-screen__body--padded': padded}"><slot /></div>
  </div>
</template>

<style scoped>
.prototype-screen { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; }
.prototype-screen__title { padding: 4px 20px 12px; }
.prototype-screen__body { display: flex; flex-direction: column; gap: 16px; }
.prototype-screen__body--padded { padding: 0 20px 20px; }
</style>
