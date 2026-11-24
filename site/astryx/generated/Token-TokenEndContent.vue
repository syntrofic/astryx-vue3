<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBadge, SChip, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
    <SText type="supporting" color="secondary">Trailing badges for counts or status</SText>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" wrap="wrap">
      <SChip label="Inbox" tone="blue">
        <template #end>
          <SBadge tone="info" :label="12" />
        </template>
      </SChip>
      <SChip label="Reviews" tone="purple">
        <template #end>
          <SBadge tone="purple" :label="3" />
        </template>
      </SChip>
      <SChip label="Resolved" tone="green">
        <template #end>
          <SBadge tone="success" label="Done" />
        </template>
      </SChip>
    </SStack>
  </SStack>
</template>
