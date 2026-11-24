<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SDisclosure, SSeparator, SStack, SText } from '../../../src'

</script>

<template>
  <SStack gap="var(--sy-astryx-spacing-3)" :max-width="480">
    <SDisclosure value="deployment">
      <SStack gap="var(--sy-astryx-spacing-1)">
        <SText type="body" color="secondary">Build 4,182 shipped to production from <code>main</code>. 847 modules compiled with no warnings, and the bundle came in at 142 KB gzipped — 3 KB under the budget.</SText>
        <SText type="supporting">Deployed by Sarah Chen · April 18, 3:42 PM · 2m 14s</SText>
      </SStack>
      <template #title>
        <SText type="body" weight="semibold">Deployment details</SText>
      </template>
    </SDisclosure>
    <SSeparator />
    <SDisclosure value="environment">
      <SStack gap="var(--sy-astryx-spacing-1)">
        <SText type="body" color="secondary">12 variables configured across production and preview. Secrets are encrypted at rest with AES-256 and are never printed in build logs.</SText>
        <SText type="supporting">Last updated March 30 by the deploy bot</SText>
      </SStack>
      <template #title>
        <SText type="body" weight="semibold">Environment variables</SText>
      </template>
    </SDisclosure>
    <SSeparator />
    <SDisclosure value="rollback">
      <SStack gap="var(--sy-astryx-spacing-1)">
        <SText type="body" color="secondary">The previous build stays warm for 24 hours, so a rollback swaps traffic back in a few seconds without a rebuild. After that window a rollback redeploys from source and takes about two minutes.</SText>
        <SText type="supporting">Previous build 4,181 · expires in 19h</SText>
      </SStack>
      <template #title>
        <SText type="body" weight="semibold">Rollback</SText>
      </template>
    </SDisclosure>
  </SStack>
</template>
