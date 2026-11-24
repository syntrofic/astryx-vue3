<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SStack, SText, SToggleButton, SToggleButtonGroup } from '../../../src'

const view = ref("list")
const formats = ref(["bold"])

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">Single selection</SText>
      <SToggleButtonGroup label="View mode" v-model="view">
        <SToggleButton value="list" label="List view" icon="template:list" :icon-only="true" />
        <SToggleButton value="grid" label="Grid view" icon="template:grid-view" :icon-only="true" />
        <SToggleButton value="table" label="Table view" icon="template:table" :icon-only="true" />
      </SToggleButtonGroup>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">Multiple selections</SText>
      <SToggleButtonGroup :multiple="true" label="Text formatting" v-model="formats">
        <SToggleButton value="bold" label="Bold" icon="template:bold" :icon-only="true" />
        <SToggleButton value="italic" label="Italic" icon="template:italic" :icon-only="true" />
        <SToggleButton value="underline" label="Underline" icon="template:underline" :icon-only="true" />
        <SToggleButton value="strikethrough" label="Strikethrough" icon="template:strikethrough" :icon-only="true" />
      </SToggleButtonGroup>
    </SStack>
  </SStack>
</template>
