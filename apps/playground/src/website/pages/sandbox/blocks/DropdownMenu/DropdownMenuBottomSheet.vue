<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {DropdownMenu, Text, VStack, useMediaQuery} from '@syntrofic/core';
import {ShareIcon} from '../../../../../templates/shared/templateIcons';
import {MenuArchiveIcon, MenuCopyIcon, MenuEditIcon} from './menuBlockIcons';

const lastAction = ref<string | null>(null);
const isCompactTouchSurface = useMediaQuery('(max-width: 639px) and (pointer: coarse) and (hover: none)');
const items = [
  {label: 'Edit project', icon: MenuEditIcon},
  {label: 'Duplicate project', icon: MenuCopyIcon},
  {label: 'Share project', icon: ShareIcon},
  {label: 'Archive project', icon: MenuArchiveIcon},
].map(({label, icon}) => ({
  label,
  icon,
  onClick: () => { lastAction.value = label; },
}));
</script>

<template>
  <VStack :gap="3">
    <DropdownMenu :button="{label: 'Project actions'}" :presentation="isCompactTouchSurface ? 'bottom-sheet' : 'popover'" :items="items" />
    <Text v-if="lastAction" type="supporting" color="secondary">Last action: {{ lastAction }}</Text>
  </VStack>
</template>
