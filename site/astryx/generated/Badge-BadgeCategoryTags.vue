<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBadge, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-6)">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SText type="supporting" color="secondary">Teams</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" style="flex-wrap: wrap">
        <SBadge tone="blue" label="Design" />
        <SBadge tone="cyan" label="DevOps" />
        <SBadge tone="green" label="Backend" />
        <SBadge tone="pink" label="Marketing" />
        <SBadge tone="purple" label="Engineering" />
        <SBadge tone="teal" label="Research" />
      </SStack>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SText type="supporting" color="secondary">Priority</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)">
        <SBadge tone="orange" label="Urgent" />
        <SBadge tone="red" label="Critical" />
        <SBadge tone="yellow" label="Review" />
      </SStack>
    </SStack>
  </SStack>
</template>
