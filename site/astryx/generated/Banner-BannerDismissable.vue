<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBanner, SStack } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SBanner tone="success" title="Deployment complete" description="Version 3.2.0 is now live in production." :dismissible="true" />
    <SBanner tone="warning" title="Scheduled maintenance tonight" description="The system will be briefly unavailable from 2:00–3:00 AM." :dismissible="true" />
    <SBanner tone="info" title="New feature available" description="Try the new dashboard layout in Settings." :dismissible="true" />
  </SStack>
</template>
