<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ContextMenu, type ContextMenuOption} from '@syntrofic/core';
import {DeleteIcon, ShareIcon} from '../../../../../templates/shared/templateIcons';
import {MenuEditIcon as EditIcon, MenuCopyIcon as CopyIcon} from '../DropdownMenu/menuBlockIcons';

const items: ContextMenuOption[] = [
  {
    label: 'Rename document',
    description: 'Change the title shown to collaborators.',
    icon: EditIcon,
    onClick: () => {},
  },
  {
    label: 'Duplicate document',
    description: 'Create a copy in the same workspace.',
    icon: CopyIcon,
    onClick: () => {},
  },
  {
    label: 'Share document',
    description: 'Invite people or copy a share link.',
    icon: ShareIcon,
    onClick: () => {},
  },
  {
    label: 'Delete document',
    description: 'Move this document to the trash.',
    icon: DeleteIcon,
    variant: 'destructive',
    onClick: () => {},
  },
];
</script>

<template>
  <ContextMenu presentation="bottom-sheet" label="Document actions" :items="items">
    <div style="display: flex; flex-direction: column; gap: 8px; padding: 32px; border: 1px solid var(--color-border-emphasized); border-radius: 12px">
      <strong>Quarterly plan</strong>
      <span>Long-press on touch or right-click for document actions.</span>
    </div>
  </ContextMenu>
</template>
