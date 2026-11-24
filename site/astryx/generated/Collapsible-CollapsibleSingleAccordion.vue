<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SDisclosure, SDisclosureGroup, SSection, SStack, SText } from '../../../src'

</script>

<template>
  <SDisclosureGroup label="Sections" :multiple="false" default-value="general">
    <SStack gap="var(--sy-astryx-spacing-2)" :max-width="440">
      <SSection>
        <SDisclosure value="general">
          <SText type="body" color="secondary">Language, time zone, and date format. Time zone drives every timestamp in the product, including exports and scheduled reports.</SText>
          <template #title>
            General
          </template>
        </SDisclosure>
      </SSection>
      <SSection>
        <SDisclosure value="privacy">
          <SText type="body" color="secondary">Control who can see your profile and activity. Turning off discovery also removes you from @-mention autocomplete for people outside your workspace.</SText>
          <template #title>
            Privacy
          </template>
        </SDisclosure>
      </SSection>
      <SSection>
        <SDisclosure value="notifications">
          <SText type="body" color="secondary">Choose what you are notified about and how it reaches you. Mentions always come through; everything else can be batched into a daily digest.</SText>
          <template #title>
            Notifications
          </template>
        </SDisclosure>
      </SSection>
    </SStack>
  </SDisclosureGroup>
</template>
