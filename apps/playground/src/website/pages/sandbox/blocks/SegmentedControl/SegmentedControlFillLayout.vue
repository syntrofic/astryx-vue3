<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core';
import {ref} from 'vue';

const value = ref('weekly');
</script>

<template>
  <div style="width: 400px; max-width: 100%">
    <SegmentedControl
      v-model:value="value"
      label="Time range"
      layout="fill">
      <SegmentedControlItem value="daily" label="Daily" />
      <SegmentedControlItem value="weekly" label="Weekly" />
      <SegmentedControlItem value="monthly" label="Monthly" />
    </SegmentedControl>
  </div>
</template>
