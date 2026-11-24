<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAvatar, SBadge, SIcon, SItem, SStack, SText } from '../../../src'

</script>

<template>
  <SStack gap="var(--sy-astryx-spacing-0)">
    <SItem label="Ada Lovelace" description="Design systems engineer" :interactive="true" @activate="() =&gt; {}">
      <template #start>
        <SAvatar name="Ada Lovelace" size="sm" />
      </template>
      <template #end>
        <SBadge label="Owner" tone="purple" />
      </template>
    </SItem>
    <SItem label="Grace Hopper" description="Compiler platform" :interactive="true" @activate="() =&gt; {}">
      <template #start>
        <SAvatar name="Grace Hopper" size="sm" />
      </template>
      <template #end>
        <SText color="secondary">Online</SText>
      </template>
    </SItem>
    <SItem label="Review handoff notes" description="Updated guidance is ready for the team" :interactive="true" @activate="() =&gt; {}">
      <template #start>
        <SIcon name="info" size="sm" color="secondary" />
      </template>
      <template #end>
        <SBadge label="New" tone="blue" />
      </template>
    </SItem>
  </SStack>
</template>
