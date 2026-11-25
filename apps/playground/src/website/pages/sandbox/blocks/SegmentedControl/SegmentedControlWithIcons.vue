<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core';
import {h, ref} from 'vue';
import GridIcon from './SegmentedBlockGridIcon.vue';
import ListIcon from './SegmentedBlockListIcon.vue';
import TableIcon from './SegmentedBlockTableIcon.vue';

const value = ref('grid');
</script>

<template>
  <SegmentedControl v-model:value="value" label="View mode">
    <SegmentedControlItem value="grid" label="Grid" :icon="h(GridIcon)" />
    <SegmentedControlItem value="list" label="List" :icon="h(ListIcon)" />
    <SegmentedControlItem value="table" label="Table" :icon="h(TableIcon)" />
  </SegmentedControl>
</template>
