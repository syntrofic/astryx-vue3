<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SButton, SHeading, SPopover, SStack, SText } from '../../../src'

const isOpen = ref(false)

</script>

<template>
  <SPopover side="bottom" label="Confirm deletion" :width="300" v-model:open="isOpen">
    <template #trigger>
      <SButton label="Delete project" variant="destructive">Delete project</SButton>
    </template>
    <template #default>
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
        <SHeading :level="4">Delete project?</SHeading>
        <SText type="body">This will permanently delete the project and all its data. This action cannot be undone.</SText>
        <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" h-align="end">
          <SButton label="Delete" variant="destructive" @click="isOpen = false">Delete</SButton>
          <SButton label="Cancel" variant="ghost" @click="isOpen = false">Cancel</SButton>
        </SStack>
      </SStack>
    </template>
  </SPopover>
</template>
