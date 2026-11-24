<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SHeading, SSection, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-0)">
    <SSection variant="section" padding="var(--sy-astryx-spacing-5)" :dividers="[&quot;bottom&quot;]">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SHeading :level="4">Account</SHeading>
        <SText type="body" color="secondary">Manage your profile, email, and password.</SText>
      </SStack>
    </SSection>
    <SSection variant="section" padding="var(--sy-astryx-spacing-5)" :dividers="[&quot;bottom&quot;]">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SHeading :level="4">Notifications</SHeading>
        <SText type="body" color="secondary">Choose what updates you receive and how.</SText>
      </SStack>
    </SSection>
    <SSection variant="section" padding="var(--sy-astryx-spacing-5)">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SHeading :level="4">Privacy</SHeading>
        <SText type="body" color="secondary">Control who can see your activity and data.</SText>
      </SStack>
    </SSection>
  </SStack>
</template>
