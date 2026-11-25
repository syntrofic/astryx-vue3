<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {Icon, Stack, Text, ToggleButton, ToggleButtonGroup} from '@syntrofic/core';
import {h, ref} from 'vue';
import {EyeIcon, EyeSlashIcon, FunnelIcon, MapPinIcon as LocationIcon} from './toggleBlockIcons';

const isVisible = ref(true);

const filters = ref<string[]>([]);
function setFilters(value: string | string[] | null) {
  if (Array.isArray(value)) filters.value = value;
}
</script>

<template>
  <Stack direction="vertical" :gap="4">
    <Stack direction="vertical" :gap="1">
      <Text type="supporting" color="secondary">
        Standalone with label and icon
      </Text>
      <Stack direction="horizontal" :gap="3" v-align="center">
        <ToggleButton
          label="Visible"
          :icon="h(Icon, {icon: EyeIcon})"
          :pressed-icon="h(Icon, {icon: EyeSlashIcon})"
          :is-pressed="isVisible"
          @pressed-change="isVisible = $event">
          {{ is-visible ? 'Visible' : 'Hidden' }}
        </ToggleButton>
      </Stack>
    </Stack>
    <Stack direction="vertical" :gap="1">
      <Text type="supporting" color="secondary">
        Labeled group — filter toolbar
      </Text>
      <ToggleButtonGroup
        type="multiple"
        :value="filters"
        @update:value="setFilters"
        label="Filters">
        <ToggleButton
          value="filter"
          label="Filter"
          :icon="h(Icon, {icon: FunnelIcon})">
          Filter
        </ToggleButton>
        <ToggleButton
          value="nearby"
          label="Nearby"
          :icon="h(Icon, {icon: LocationIcon})">
          Nearby
        </ToggleButton>
      </ToggleButtonGroup>
    </Stack>
  </Stack>
</template>
