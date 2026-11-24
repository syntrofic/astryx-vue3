<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SMoreMenu, SStack } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" v-align="center" h-align="between" style="width: min(100%, 360px); padding: 16px; border: 1px solid var(--sy-astryx-color-border-emphasized); border-radius: 12px">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <strong>Quarterly plan</strong>
      <span>Updated a few minutes ago</span>
    </SStack>
    <SMoreMenu presentation="bottom-sheet" label="Project actions" :items="[{&quot;id&quot;:&quot;action-0&quot;,&quot;label&quot;:&quot;Rename project&quot;,&quot;description&quot;:&quot;Update the project title.&quot;,&quot;icon&quot;:&quot;template:edit&quot;},{&quot;id&quot;:&quot;action-1&quot;,&quot;label&quot;:&quot;Duplicate project&quot;,&quot;description&quot;:&quot;Create a copy in this workspace.&quot;,&quot;icon&quot;:&quot;template:copy&quot;},{&quot;id&quot;:&quot;action-2&quot;,&quot;label&quot;:&quot;Share project&quot;,&quot;description&quot;:&quot;Invite people to collaborate.&quot;,&quot;icon&quot;:&quot;template:share&quot;},{&quot;id&quot;:&quot;action-3&quot;,&quot;label&quot;:&quot;Delete project&quot;,&quot;description&quot;:&quot;Move this project to the trash.&quot;,&quot;icon&quot;:&quot;template:delete&quot;,&quot;tone&quot;:&quot;danger&quot;}]" />
  </SStack>
</template>
