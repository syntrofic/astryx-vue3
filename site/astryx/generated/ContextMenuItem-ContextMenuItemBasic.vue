<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SContextMenu, SContextMenuItem } from '../../../src'

</script>

<template>
  <SContextMenu label="Actions">
    <template #trigger>
      <div style="padding: 48px; border-width: 2px; border-style: dashed; border-color: var(--sy-astryx-color-border); border-radius: 8px; text-align: center; color: var(--sy-astryx-color-text-secondary); user-select: none">Right-click this area</div>
    </template>
    <template #default>
      <SContextMenuItem label="Edit" description="Modify this item" @select="() =&gt; {}" />
      <SContextMenuItem label="Duplicate" description="Create a copy" @select="() =&gt; {}" />
      <SContextMenuItem label="Delete" description="This action cannot be undone" @select="() =&gt; {}" />
    </template>
  </SContextMenu>
</template>
