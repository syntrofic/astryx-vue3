<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {CheckboxInput, Divider, Stack} from '@syntrofic/core';
import {computed, ref} from 'vue';

const labels = ['Email notifications', 'Push notifications', 'SMS alerts', 'Slack messages'];
const items = ref([true, false, true, false]);
const checkedCount = computed(() => items.value.filter(Boolean).length);
const selectAllValue = computed(() => checkedCount.value === 0 ? false : checkedCount.value === labels.length ? true : 'indeterminate');
function selectAll(checked: boolean) {
  items.value = labels.map(() => checked);
}
</script>

<template>
  <Stack direction="vertical" :gap="3">
    <CheckboxInput label="Select all notifications" :description="`${checkedCount} of ${labels.length} enabled`" :value="selectAllValue" @change="selectAll" />
    <Divider />
    <Stack direction="vertical" :gap="3">
      <CheckboxInput v-for="(label, index) in labels" :key="label" :label="label" :value="items[index]" @change="items[index] = $event" />
    </Stack>
  </Stack>
</template>
