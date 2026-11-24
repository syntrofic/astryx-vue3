<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAvatar, SButton, SHeading, SHoverCard, SStack, SText } from '../../../src'

</script>

<template>
  <SHoverCard label="Preview" side="top">
    <template #trigger>
      <SButton label="@janedoe" variant="ghost" />
    </template>
    <template #default>
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" style="width: 240px">
        <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
          <SAvatar name="Jane Doe" size="lg" />
          <SStack direction="vertical" gap="var(--sy-astryx-spacing-0)">
            <SHeading :level="5">Jane Doe</SHeading>
            <SText type="supporting" color="secondary">Software Engineer</SText>
          </SStack>
        </SStack>
        <SText type="body" color="secondary">Building great products with great people.</SText>
      </SStack>
    </template>
  </SHoverCard>
</template>
