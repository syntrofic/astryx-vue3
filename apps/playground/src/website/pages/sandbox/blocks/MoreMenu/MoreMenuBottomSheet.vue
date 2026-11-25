<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {MoreMenu, type DropdownMenuOption, HStack, VStack} from '@syntrofic/core';
import {DeleteIcon, ShareIcon} from '../../../../../templates/shared/templateIcons';
import {MenuEditIcon as EditIcon, MenuCopyIcon as CopyIcon} from '../DropdownMenu/menuBlockIcons';

const items: DropdownMenuOption[] = [
  {
    label: 'Rename project',
    description: 'Update the project title.',
    icon: EditIcon,
    onClick: () => {},
  },
  {
    label: 'Duplicate project',
    description: 'Create a copy in this workspace.',
    icon: CopyIcon,
    onClick: () => {},
  },
  {
    label: 'Share project',
    description: 'Invite people to collaborate.',
    icon: ShareIcon,
    onClick: () => {},
  },
  {
    label: 'Delete project',
    description: 'Move this project to the trash.',
    icon: DeleteIcon,
    variant: 'destructive',
    onClick: () => {},
  },
];
</script>

<template>
  <HStack :gap="4" v-align="center" h-align="between"
    style="width: min(100%, 360px); padding: 16px; border: 1px solid var(--color-border-emphasized); border-radius: 12px">
    <VStack :gap="1">
      <strong>Quarterly plan</strong>
      <span>Updated a few minutes ago</span>
    </VStack>
    <MoreMenu presentation="bottom-sheet" label="Project actions" :items="items" />
  </HStack>
</template>
