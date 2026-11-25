<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {CheckboxList, CheckboxListItem} from '@syntrofic/core/CheckboxList';

defineProps<{value: string[]}>();
const emit = defineEmits<{change: [string[]]}>();
const statuses = ['Healthy', 'Degraded', 'Down'];
</script>

<template>
  <CheckboxList label="Status" :value="value" has-dividers :on-change="next => emit('change', next)">
    <CheckboxListItem v-for="status in statuses" :key="status" :label="status" :value="status" class="prototype-table-filter-item" />
  </CheckboxList>
</template>

<style scoped>
.prototype-table-filter-item {
  margin-inline: calc(-1 * var(--spacing-2));
}
</style>
