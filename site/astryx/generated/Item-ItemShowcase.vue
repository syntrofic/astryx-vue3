<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAvatar, SBadge, SIcon, SItem, SStack, SText } from '../../../src'

</script>

<template>
  <SStack gap="var(--sy-astryx-spacing-0)">
    <SItem label="Alice Johnson" description="Engineering Lead" :interactive="true" @activate="() =&gt; {}">
      <template #start>
        <SAvatar name="Alice Johnson" :size="40" />
      </template>
      <template #end>
        <SBadge label="Admin" />
      </template>
    </SItem>
    <SItem label="Build completed successfully" description="Pipeline #4521 — all 42 tests passed" :description-lines="1" :interactive="true" @activate="() =&gt; {}">
      <template #start>
        <SIcon name="template:notification" size="sm" />
      </template>
      <template #end>
        <SText color="secondary">5h ago</SText>
      </template>
    </SItem>
    <SItem label="design-spec.pdf" description="Modified 2 hours ago" :selected="true" :interactive="true" @activate="() =&gt; {}">
      <template #start>
        <SIcon name="template:file" size="sm" />
      </template>
      <template #end>
        <SText color="secondary">2.4 MB</SText>
      </template>
    </SItem>
    <SItem label="Compact menu item" density="compact" :interactive="true" @activate="() =&gt; {}">
      <template #start>
        <SIcon name="template:user" size="sm" />
      </template>
    </SItem>
  </SStack>
</template>
