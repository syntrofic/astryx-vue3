<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SCenter, SIcon, SStack, SText } from '../../../src'

</script>

<template>
  <SCard :width="400" max-width="100%">
    <SCenter :height="200">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" h-align="center">
        <SIcon name="template:inbox" size="lg" color="secondary" />
        <SText type="body" weight="bold">No messages yet</SText>
        <SText type="supporting" color="secondary">Messages from your team will appear here.</SText>
      </SStack>
    </SCenter>
  </SCard>
</template>
