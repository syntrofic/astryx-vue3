<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SButton, SHeading, SPopover, SSeparator, SStack, SText } from '../../../src'

const isOpen = ref(false)

</script>

<template>
  <SPopover :autofocus="false" side="bottom" label="Settings" :width="280" v-model:open="isOpen">
    <template #trigger>
      <SButton label="Settings">Settings</SButton>
    </template>
    <template #default>
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
        <SHeading :level="4" :tab-index="0">Settings</SHeading>
        <SSeparator />
        <SText type="body">Notifications, dark mode, and sound preferences.</SText>
      </SStack>
    </template>
  </SPopover>
</template>
