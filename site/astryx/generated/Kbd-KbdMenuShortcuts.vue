<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SKbd, SList, SListItem } from '../../../src'

</script>

<template>
  <SCard padding="var(--sy-astryx-spacing-0)">
    <SList density="compact">
      <SListItem label="Cut">
        <template #end>
          <SKbd keys="mod+x" />
        </template>
      </SListItem>
      <SListItem label="Copy">
        <template #end>
          <SKbd keys="mod+c" />
        </template>
      </SListItem>
      <SListItem label="Paste">
        <template #end>
          <SKbd keys="mod+v" />
        </template>
      </SListItem>
      <SListItem label="Undo">
        <template #end>
          <SKbd keys="mod+z" />
        </template>
      </SListItem>
      <SListItem label="Redo">
        <template #end>
          <SKbd keys="mod+shift+z" />
        </template>
      </SListItem>
    </SList>
  </SCard>
</template>
