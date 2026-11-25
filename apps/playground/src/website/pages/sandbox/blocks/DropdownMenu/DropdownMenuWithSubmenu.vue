<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {DropdownMenu, DropdownMenuItem, DropdownMenuSubMenu, Text, VStack} from '@syntrofic/core';

import {DeleteIcon, FolderIcon} from '../../../../../templates/shared/templateIcons';
import {MenuEditIcon} from './menuBlockIcons';

const lastAction = ref<string | null>(null);
</script>

<template>
  <VStack :gap="3">
    <DropdownMenu :button="{label: 'Actions'}">
      <DropdownMenuItem :icon="MenuEditIcon" label="Rename" @click="lastAction = 'Rename'" />
      <DropdownMenuSubMenu :icon="FolderIcon" label="Move to">
        <DropdownMenuItem label="Projects" @click="lastAction = 'Move to Projects'" />
        <DropdownMenuItem label="Archive" @click="lastAction = 'Move to Archive'" />
        <DropdownMenuItem label="Trash" @click="lastAction = 'Move to Trash'" />
      </DropdownMenuSubMenu>
      <DropdownMenuItem :icon="DeleteIcon" label="Delete" @click="lastAction = 'Delete'" />
    </DropdownMenu>
    <Text v-if="lastAction" type="supporting" color="secondary">Last action: {{ lastAction }}</Text>
  </VStack>
</template>
