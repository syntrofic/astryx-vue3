<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SButtonGroup, SStack, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-6)" v-align="center">
    <SButtonGroup label="Clipboard actions">
      <SButton label="Copy" icon="template:copy-text" @click="showToast({&quot;body&quot;:&quot;Demo: the selection would be copied here&quot;})" />
      <SButton label="Cut" icon="template:cut" @click="showToast({&quot;body&quot;:&quot;Demo: the selection would be cut here&quot;})" />
      <SButton label="Paste" icon="template:paste" @click="showToast({&quot;body&quot;:&quot;Demo: the clipboard would be pasted here&quot;})" />
    </SButtonGroup>
    <SButtonGroup label="Save options">
      <SButton label="Save" variant="primary" @click="showToast({&quot;body&quot;:&quot;Demo: your changes would be saved here&quot;})" />
      <SButton :icon-only="true" label="Save options" variant="primary" icon="template:chevron-down" @click="showToast({&quot;body&quot;:&quot;Demo: more ways to save would open here&quot;})" />
    </SButtonGroup>
  </SStack>
</template>
