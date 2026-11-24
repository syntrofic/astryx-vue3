<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SContextMenu } from '../../../src'

</script>

<template>
  <SContextMenu label="Actions" presentation="adaptive" :items="[{&quot;id&quot;:&quot;action-0&quot;,&quot;label&quot;:&quot;Cut&quot;},{&quot;id&quot;:&quot;action-1&quot;,&quot;label&quot;:&quot;Copy&quot;},{&quot;id&quot;:&quot;action-2&quot;,&quot;label&quot;:&quot;Paste&quot;},{&quot;id&quot;:&quot;action-3&quot;,&quot;kind&quot;:&quot;separator&quot;},{&quot;id&quot;:&quot;action-4&quot;,&quot;label&quot;:&quot;Delete&quot;}]">
    <template #trigger>
      <div style="padding: 48px; border-width: 2px; border-style: dashed; border-color: var(--sy-astryx-color-border-emphasized); border-radius: 8px; text-align: center; color: var(--sy-astryx-color-text-secondary); user-select: none">Long-press or right-click this area</div>
    </template>
  </SContextMenu>
</template>
