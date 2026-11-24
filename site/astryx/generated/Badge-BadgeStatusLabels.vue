<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBadge, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-6)">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SText type="supporting" color="secondary">System status</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
        <SBadge tone="success" label="Active" />
        <SBadge tone="warning" label="Pending" />
        <SBadge tone="danger" label="Failed" />
      </SStack>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SText type="supporting" color="secondary">Workflow</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
        <SBadge tone="neutral" label="Draft" />
        <SBadge tone="info" label="In Review" />
      </SStack>
    </SStack>
  </SStack>
</template>
