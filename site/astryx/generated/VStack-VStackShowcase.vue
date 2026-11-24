<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBadge, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-10)" h-align="center">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SText type="supporting" color="secondary">gap=2</SText>
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
        <SBadge label="Step 1" />
        <SBadge label="Step 2" />
        <SBadge label="Step 3" />
      </SStack>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SText type="supporting" color="secondary">gap=4</SText>
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
        <SBadge label="Step 1" />
        <SBadge label="Step 2" />
        <SBadge label="Step 3" />
      </SStack>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SText type="supporting" color="secondary">gap=6</SText>
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-6)">
        <SBadge label="Step 1" />
        <SBadge label="Step 2" />
        <SBadge label="Step 3" />
      </SStack>
    </SStack>
  </SStack>
</template>
