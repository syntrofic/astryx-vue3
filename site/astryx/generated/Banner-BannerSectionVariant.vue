<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBanner, SButton, SStack, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SBanner tone="warning" title="Scheduled downtime" description="All services will be unavailable on Sunday from 2:00–4:00 AM." variant="section" :dismissible="true" />
    <SBanner tone="info" title="Welcome to the new dashboard" description="We have redesigned the layout based on your feedback." variant="section">
      <template #actions>
        <SButton label="Take a tour" variant="secondary" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: the dashboard tour would start here&quot;})" />
      </template>
    </SBanner>
  </SStack>
</template>
