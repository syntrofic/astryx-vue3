<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SChip, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-10)">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SText type="supporting" color="secondary">Active filters</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" wrap="wrap">
        <SChip label="Status: Open" tone="green" :removable="true" @remove="() =&gt; {}" />
        <SChip label="Priority: High" tone="red" :removable="true" @remove="() =&gt; {}" />
        <SChip label="Team: Design" tone="purple" :removable="true" @remove="() =&gt; {}" />
      </SStack>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SText type="supporting" color="secondary">Selected recipients</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" wrap="wrap">
        <SChip label="Sarah Chen" tone="blue" :removable="true" @remove="() =&gt; {}" />
        <SChip label="Alex Rivera" tone="blue" :removable="true" @remove="() =&gt; {}" />
        <SChip label="Jordan Lee" tone="blue" :removable="true" @remove="() =&gt; {}" />
      </SStack>
    </SStack>
  </SStack>
</template>
