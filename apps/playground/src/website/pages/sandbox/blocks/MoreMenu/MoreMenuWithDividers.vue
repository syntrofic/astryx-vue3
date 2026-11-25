<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {MoreMenu, type DropdownMenuOption} from '@syntrofic/core';
import {DeleteIcon} from '../../../../../templates/shared/templateIcons';
import {MenuEditIcon as EditIcon, MenuCopyIcon as CopyIcon} from '../DropdownMenu/menuBlockIcons';

const items: DropdownMenuOption[] = [
  {label: 'Edit', icon: EditIcon, onClick: () => {}},
  {label: 'Duplicate', icon: CopyIcon, onClick: () => {}},
  {type: 'divider'},
  {label: 'Delete', icon: DeleteIcon, onClick: () => {}},
];
</script>

<template>
  <MoreMenu variant="secondary" :items="items" />
</template>
