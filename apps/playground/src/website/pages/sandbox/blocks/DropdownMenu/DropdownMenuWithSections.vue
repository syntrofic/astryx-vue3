<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {DropdownMenu, type DropdownMenuOption, Text, VStack} from '@syntrofic/core';

const lastAction = ref<string | null>(null);

const items: DropdownMenuOption[] = [
  {
    type: 'section',
    title: 'Create',
    items: [
      {
        label: 'New document',
        onClick: () => { lastAction.value = 'New document'; },
      },
      {
        label: 'New spreadsheet',
        onClick: () => { lastAction.value = 'New spreadsheet'; },
      },
      {label: 'New folder', onClick: () => { lastAction.value = 'New folder'; }},
    ],
  },
  {
    type: 'section',
    title: 'Manage',
    items: [
      {label: 'Share', onClick: () => { lastAction.value = 'Share'; }},
      {label: 'Move', onClick: () => { lastAction.value = 'Move'; }},
      {label: 'Archive', onClick: () => { lastAction.value = 'Archive'; }},
    ],
  },
];
</script>

<template>
  <VStack :gap="3">
    <DropdownMenu :button="{label: 'File', variant: 'ghost'}" :items="items" />
    <Text v-if="lastAction" type="supporting" color="secondary">Selected: {{ lastAction }}</Text>
  </VStack>
</template>
