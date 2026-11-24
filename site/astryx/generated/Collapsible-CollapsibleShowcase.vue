<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SDisclosure, SDisclosureGroup, SStack, SText } from '../../../src'

</script>

<template>
  <SCard :width="420" max-width="100%">
    <SDisclosureGroup label="Sections" :multiple="false" default-value="notifications">
      <SStack gap="var(--sy-astryx-spacing-4)">
        <SDisclosure value="general">
          <SText type="body" color="secondary">Display name, language, and time zone. Time zone drives every date shown in the product, including scheduled reports.</SText>
          <template #title>
            <SText type="body" weight="semibold">General</SText>
          </template>
        </SDisclosure>
        <SDisclosure value="notifications">
          <SStack gap="var(--sy-astryx-spacing-2)">
            <SText type="body" color="secondary">Choose which email and push notifications you receive. Mentions and direct messages are always delivered — everything else can be turned off or batched into a daily digest.</SText>
            <SText type="body" color="secondary">Quiet hours pause push notifications overnight in your local time zone without affecting email.</SText>
          </SStack>
          <template #title>
            <SText type="body" weight="semibold">Notifications</SText>
          </template>
        </SDisclosure>
        <SDisclosure value="privacy">
          <SText type="body" color="secondary">Control who can see your profile and activity, and whether your workspace appears in search for people outside your organization.</SText>
          <template #title>
            <SText type="body" weight="semibold">Privacy</SText>
          </template>
        </SDisclosure>
      </SStack>
    </SDisclosureGroup>
  </SCard>
</template>
