<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {Icon, Stack, Text, ToggleButton, ToggleButtonGroup} from '@syntrofic/core';
import {h, ref} from 'vue';
import {ListBulletIcon as ListIcon, Squares2X2Icon as GridViewIcon, TableCellsIcon as TableIcon, BoldIcon, ItalicIcon, UnderlineIcon, StrikethroughIcon} from './toggleBlockIcons';

const view = ref<string | null>('list');
function setView(value: string | string[] | null) {
  if (typeof value === 'string' || value === null) view.value = value;
}

const formats = ref<string[]>(['bold']);
function setFormats(value: string | string[] | null) {
  if (Array.isArray(value)) formats.value = value;
}
</script>

<template>
  <Stack direction="vertical" :gap="4">
    <Stack direction="vertical" :gap="1">
      <Text type="supporting" color="secondary">
        Single selection
      </Text>
      <ToggleButtonGroup :value="view" @update:value="setView" label="View mode">
        <ToggleButton
          value="list"
          label="List view"
          :icon="h(Icon, {icon: ListIcon})"
          is-icon-only
        />
        <ToggleButton
          value="grid"
          label="Grid view"
          :icon="h(Icon, {icon: GridViewIcon})"
          is-icon-only
        />
        <ToggleButton
          value="table"
          label="Table view"
          :icon="h(Icon, {icon: TableIcon})"
          is-icon-only
        />
      </ToggleButtonGroup>
    </Stack>
    <Stack direction="vertical" :gap="1">
      <Text type="supporting" color="secondary">
        Multiple selections
      </Text>
      <ToggleButtonGroup
        type="multiple"
        :value="formats"
        @update:value="setFormats"
        label="Text formatting">
        <ToggleButton
          value="bold"
          label="Bold"
          :icon="h(Icon, {icon: BoldIcon})"
          is-icon-only
        />
        <ToggleButton
          value="italic"
          label="Italic"
          :icon="h(Icon, {icon: ItalicIcon})"
          is-icon-only
        />
        <ToggleButton
          value="underline"
          label="Underline"
          :icon="h(Icon, {icon: UnderlineIcon})"
          is-icon-only
        />
        <ToggleButton
          value="strikethrough"
          label="Strikethrough"
          :icon="h(Icon, {icon: StrikethroughIcon})"
          is-icon-only
        />
      </ToggleButtonGroup>
    </Stack>
  </Stack>
</template>
