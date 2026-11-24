<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBadge, SIcon, SItem, SStack, SText } from '../../../src'

</script>

<template>
  <SStack gap="var(--sy-astryx-spacing-0)">
    <SItem label="Build passed" description="Production deploy completed">
      <template #start>
        <SIcon name="check" size="sm" color="success" />
      </template>
      <template #end>
        <SText color="secondary">2m ago</SText>
      </template>
    </SItem>
    <SItem label="High memory usage" description="Worker pool is above the warning threshold" :highlighted="true">
      <template #start>
        <SIcon name="warning" size="sm" color="warning" />
      </template>
      <template #end>
        <SBadge label="Warning" tone="warning" />
      </template>
    </SItem>
    <SItem label="Sync failed" description="Retry after checking service credentials" :selected="true">
      <template #start>
        <SIcon name="error" size="sm" color="error" />
      </template>
      <template #end>
        <SBadge label="Action" tone="danger" />
      </template>
    </SItem>
  </SStack>
</template>
