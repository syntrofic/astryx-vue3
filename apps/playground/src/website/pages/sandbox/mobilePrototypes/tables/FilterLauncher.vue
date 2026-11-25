<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {TextInput} from '@syntrofic/core/TextInput';
import {FilterIcon} from '../overlays/overlayIcons';

defineProps<{count: number}>();
const emit = defineEmits<{open: []}>();
</script>

<template>
  <div class="prototype-filter-launcher">
    <div class="prototype-filter-launcher__search">
      <TextInput label="Search" is-label-hidden placeholder="Search services" start-icon="search" value="" :on-change="() => {}" />
    </div>
    <Button label="Filter" variant="secondary" :icon="FilterIcon({width: 16, height: 16})"
      :end-content="count ? h(Badge, {label: String(count), variant: 'info'}) : undefined"
      :on-click="() => emit('open')" />
  </div>
</template>

<style scoped>
.prototype-filter-launcher { display: flex; align-items: center; gap: 8px; }
.prototype-filter-launcher__search { flex: 1; min-width: 0; }
</style>
