<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SContextMenu } from '../../../src'

</script>

<template>
  <SContextMenu label="Document actions" presentation="bottom-sheet" :items="[{&quot;id&quot;:&quot;action-0&quot;,&quot;label&quot;:&quot;Rename document&quot;,&quot;description&quot;:&quot;Change the title shown to collaborators.&quot;,&quot;icon&quot;:&quot;template:edit&quot;},{&quot;id&quot;:&quot;action-1&quot;,&quot;label&quot;:&quot;Duplicate document&quot;,&quot;description&quot;:&quot;Create a copy in the same workspace.&quot;,&quot;icon&quot;:&quot;template:copy&quot;},{&quot;id&quot;:&quot;action-2&quot;,&quot;label&quot;:&quot;Share document&quot;,&quot;description&quot;:&quot;Invite people or copy a share link.&quot;,&quot;icon&quot;:&quot;template:share&quot;},{&quot;id&quot;:&quot;action-3&quot;,&quot;label&quot;:&quot;Delete document&quot;,&quot;description&quot;:&quot;Move this document to the trash.&quot;,&quot;icon&quot;:&quot;template:delete&quot;,&quot;tone&quot;:&quot;danger&quot;}]">
    <template #trigger>
      <div style="display: flex; flex-direction: column; gap: 8px; padding: 32px; border: 1px solid var(--sy-astryx-color-border-emphasized); border-radius: 12px">
        <strong>Quarterly plan</strong>
        <span>Long-press on touch or right-click for document actions.</span>
      </div>
    </template>
  </SContextMenu>
</template>
