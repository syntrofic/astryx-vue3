<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core';
import {ref} from 'vue';

const value = ref('hourly');
</script>

<template>
  <SegmentedControl
    v-model:value="value"
    label="Data granularity">
    <SegmentedControlItem value="hourly" label="Hourly" />
    <SegmentedControlItem value="daily" label="Daily" />
    <SegmentedControlItem value="weekly" label="Weekly" is-disabled />
  </SegmentedControl>
</template>
