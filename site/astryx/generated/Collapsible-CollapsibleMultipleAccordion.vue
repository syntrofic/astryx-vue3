<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SDisclosure, SDisclosureGroup, SStack, SText } from '../../../src'

</script>

<template>
  <SDisclosureGroup label="Sections" :multiple="true" :default-value="[&quot;features&quot;,&quot;pricing&quot;]">
    <SStack gap="var(--sy-astryx-spacing-2)" :max-width="440">
      <SCard>
        <SDisclosure value="features">
          <SText type="body" color="secondary">Real-time collaboration, full version history, and granular permissions. Every plan includes unlimited documents and unlimited guests — seats are counted for editors only.</SText>
          <template #title>
            Features
          </template>
        </SDisclosure>
      </SCard>
      <SCard>
        <SDisclosure value="pricing">
          <SStack gap="var(--sy-astryx-spacing-2)">
            <SText type="body" color="secondary">Free for up to 5 editors. Pro is $12 per editor per month billed annually, or $15 month to month.</SText>
            <SText type="supporting">Non-profit and education pricing is 50% off any paid plan.</SText>
          </SStack>
          <template #title>
            Pricing
          </template>
        </SDisclosure>
      </SCard>
      <SCard>
        <SDisclosure value="integrations">
          <SText type="body" color="secondary">Slack, GitHub, Jira, Figma, and 40 more through pre-built connectors, plus a REST API and outbound webhooks for anything not on the list.</SText>
          <template #title>
            Integrations
          </template>
        </SDisclosure>
      </SCard>
    </SStack>
  </SDisclosureGroup>
</template>
