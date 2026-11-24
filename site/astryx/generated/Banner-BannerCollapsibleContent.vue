<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBanner, SButton, SList, SListItem, SStack, SText, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SBanner tone="warning" title="Configuration changes detected" description="Review the changes before they take effect." :dismissible="true" :expanded="true">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SText type="supporting" color="secondary">Changed settings:</SText>
      <SList density="compact">
        <SListItem label="Authentication method updated" />
        <SListItem label="Rate limits modified" />
      </SList>
    </SStack>
    <template #actions>
      <SButton label="Review" variant="secondary" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: the changed settings would open for review here&quot;})" />
    </template>
  </SBanner>
</template>
