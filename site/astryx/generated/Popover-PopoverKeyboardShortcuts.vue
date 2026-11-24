<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SHeading, SPopover, SSeparator, SStack, SText } from '../../../src'

</script>

<template>
  <SPopover side="bottom" label="Keyboard shortcuts" :width="260">
    <template #trigger>
      <SButton label="Shortcuts">Shortcuts</SButton>
    </template>
    <template #default>
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
        <SHeading :level="4">Keyboard shortcuts</SHeading>
        <SSeparator />
        <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)">
          <SText type="body" weight="bold">⌘K</SText>
          <SText type="body">Command palette</SText>
        </SStack>
        <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)">
          <SText type="body" weight="bold">⌘/</SText>
          <SText type="body">Toggle sidebar</SText>
        </SStack>
        <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)">
          <SText type="body" weight="bold">⌘.</SText>
          <SText type="body">Quick actions</SText>
        </SStack>
      </SStack>
    </template>
  </SPopover>
</template>
