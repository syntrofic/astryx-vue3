<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SHeading, SStack, SText } from '../../../src'

</script>

<template>
  <SCard :width="360">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SHeading :level="3">Project Overview</SHeading>
      <SText type="body" color="secondary">This project tracks the redesign of the onboarding flow. The goal is to reduce drop-off by 15% in Q2.</SText>
      <SText type="supporting" color="secondary">Last updated 2 hours ago</SText>
    </SStack>
  </SCard>
</template>
