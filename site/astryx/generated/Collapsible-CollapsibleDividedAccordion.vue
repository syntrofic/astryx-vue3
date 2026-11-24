<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SDisclosure, SDisclosureGroup, SLink, SStack, SText } from '../../../src'

</script>

<template>
  <SStack gap="var(--sy-astryx-spacing-3)" :max-width="560">
    <SText type="label">Billing and plans</SText>
    <SDisclosureGroup label="Sections" :multiple="false" :dividers="true" default-value="proration">
      <SDisclosure value="proration">
        <SStack gap="var(--sy-astryx-spacing-2)">
          <SText type="body" color="secondary">Upgrades take effect immediately and we charge the difference for the days remaining in the cycle. Downgrades take effect at the next renewal, so you keep the higher tier until the period you already paid for runs out.</SText>
          <SText type="body" color="secondary">Seat changes work the same way: added seats are prorated to the day, removed seats free up at renewal.</SText>
        </SStack>
        <template #title>
          <SText type="body" weight="semibold">How is my bill prorated when I change plans mid-cycle?</SText>
        </template>
      </SDisclosure>
      <SDisclosure value="username">
        <SText type="body" color="secondary">Once every 30 days, from your profile settings. Old links keep working — we redirect them for a year.</SText>
        <template #title>
          <SText type="body" weight="semibold">Can I change my username?</SText>
        </template>
      </SDisclosure>
      <SDisclosure value="cancel">
        <SStack gap="var(--sy-astryx-spacing-2)">
          <SText type="body" color="secondary">Your workspace goes read-only at the end of the billing period. Nothing is deleted for 30 days, so reactivating inside that window restores everything exactly as it was.</SText>
          <SText type="body" color="secondary">After 30 days the workspace and its backups are permanently removed. Export first if you want a copy — an export covers documents, comments, and version history.</SText>
          <SLink href="#export" :standalone="true" :underline="true">How to export your workspace</SLink>
        </SStack>
        <template #title>
          <SText type="body" weight="semibold">What happens to my data if I cancel?</SText>
        </template>
      </SDisclosure>
      <SDisclosure value="discounts">
        <SText type="body" color="secondary">Yes — 50% off any paid plan for registered non-profits and accredited schools. Email your documentation and we usually apply it within two business days.</SText>
        <template #title>
          <SText type="body" weight="semibold">Do you offer discounts for non-profits or education?</SText>
        </template>
      </SDisclosure>
    </SDisclosureGroup>
  </SStack>
</template>
