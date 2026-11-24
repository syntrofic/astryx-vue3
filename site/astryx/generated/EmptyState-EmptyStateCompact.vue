<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SEmptyState, SIcon, SStack, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SEmptyState title="No notifications" description="You're all caught up. New notifications will appear here." size="sm">
    <template #media>
      <SIcon name="template:inbox" size="lg" />
    </template>
    <template #actions>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)">
        <SButton label="Settings" variant="secondary" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: notification settings would open here&quot;})" />
        <SButton label="Refresh" variant="primary" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: notifications would be checked again here&quot;})" />
      </SStack>
    </template>
  </SEmptyState>
</template>
