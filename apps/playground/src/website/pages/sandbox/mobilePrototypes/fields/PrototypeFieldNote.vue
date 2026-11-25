<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {Text} from '@syntrofic/core/Text';
</script>

<template>
  <div class="field-note"><Text type="supporting"><slot /></Text></div>
</template>

<style scoped>
.field-note {
  background: var(--color-background-muted);
  border-radius: var(--radius-element);
  padding: 10px 12px;
}
</style>
