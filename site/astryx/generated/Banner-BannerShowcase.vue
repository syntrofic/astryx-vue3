<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBanner, SStack } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)" style="max-width: 800px">
    <SBanner tone="info" title="A new software update is available." />
    <SBanner tone="success" title="Your changes have been saved." />
    <SBanner tone="warning" title="Your trial expires in 3 days." description="Upgrade to keep access to all features." />
    <SBanner tone="danger" title="Payment failed." description="Update your billing information to continue." />
  </SStack>
</template>
