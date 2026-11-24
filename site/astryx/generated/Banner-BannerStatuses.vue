<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBanner, SStack } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SBanner tone="info" title="A new software update is available" description="Version 2.4.1 includes performance improvements and bug fixes." />
    <SBanner tone="success" title="Changes saved" description="Your profile information has been updated successfully." />
    <SBanner tone="warning" title="Storage almost full" description="You have used 90% of your available storage." />
    <SBanner tone="danger" title="Build failed" description="3 tests did not pass. Check the logs for details." />
  </SStack>
</template>
