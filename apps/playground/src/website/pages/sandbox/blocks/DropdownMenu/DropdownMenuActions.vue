<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {DropdownMenu, type DropdownMenuOption, Text, VStack} from '@syntrofic/core';

const lastAction = ref<string | null>(null);

const items: DropdownMenuOption[] = [
  {label: 'Edit', onClick: () => { lastAction.value = 'Edit'; }},
  {label: 'Duplicate', onClick: () => { lastAction.value = 'Duplicate'; }},
  {label: 'Move to folder', onClick: () => { lastAction.value = 'Move'; }},
  {type: 'divider'},
  {label: 'Archive', onClick: () => { lastAction.value = 'Archive'; }},
  {label: 'Delete', onClick: () => { lastAction.value = 'Delete'; }},
];
</script>

<template>
  <VStack :gap="3">
    <DropdownMenu :button="{label: 'Actions'}" :items="items" />
    <Text v-if="lastAction" type="supporting" color="secondary">Last action: {{ lastAction }}</Text>
  </VStack>
</template>
