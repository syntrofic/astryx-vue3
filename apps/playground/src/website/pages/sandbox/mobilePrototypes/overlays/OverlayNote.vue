<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Text} from '@syntrofic/core/Text';
</script>

<template>
  <div class="prototype-overlay-note"><Text type="supporting"><slot /></Text></div>
</template>

<style scoped>
.prototype-overlay-note {
  background: var(--color-background-muted);
  border-radius: var(--radius-element);
  padding: 10px 12px;
}
</style>
