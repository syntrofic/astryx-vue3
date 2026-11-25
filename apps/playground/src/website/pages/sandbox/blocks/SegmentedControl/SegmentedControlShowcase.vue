<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core';
import {ref} from 'vue';

const value = ref('grid');
</script>

<template>
  <SegmentedControl v-model:value="value" label="View mode">
    <SegmentedControlItem value="grid" label="Grid" />
    <SegmentedControlItem value="list" label="List" />
    <SegmentedControlItem value="table" label="Table" />
  </SegmentedControl>
</template>
