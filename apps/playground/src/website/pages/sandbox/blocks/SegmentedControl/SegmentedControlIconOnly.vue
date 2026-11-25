<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core';
import {h, ref} from 'vue';
import GridIcon from './SegmentedBlockGridIcon.vue';
import ListIcon from './SegmentedBlockListIcon.vue';

const value = ref('grid');
</script>

<template>
  <SegmentedControl
    v-model:value="value"
    label="View mode"
    size="sm">
    <SegmentedControlItem
      value="grid"
      label="Grid"
      is-label-hidden
      :icon="h(GridIcon)"
    />
    <SegmentedControlItem
      value="list"
      label="List"
      is-label-hidden
      :icon="h(ListIcon)"
    />
  </SegmentedControl>
</template>
