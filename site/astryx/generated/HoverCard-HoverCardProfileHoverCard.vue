<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAvatar, SButton, SHeading, SHoverCard, SIcon, SStack, SText } from '../../../src'

</script>

<template>
  <SHoverCard label="Preview" side="bottom">
    <template #trigger>
      <SButton label="@janedoe" variant="ghost" />
    </template>
    <template #default>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="start" style="max-width: 280px">
        <SAvatar name="Jane Doe" :size="48" style="flex-shrink: 0" />
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
          <SHeading :level="3">@janedoe</SHeading>
          <SText type="body" color="secondary">Crafting accessible, scalable design systems for modern teams.</SText>
          <SStack direction="horizontal" gap="var(--sy-astryx-spacing-1)" v-align="center">
            <SIcon name="template:calendar" size="xsm" color="secondary" />
            <SText type="supporting" color="secondary">March 2024</SText>
          </SStack>
        </SStack>
      </SStack>
    </template>
  </SHoverCard>
</template>
