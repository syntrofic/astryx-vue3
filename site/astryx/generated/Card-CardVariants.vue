<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" style="flex-wrap: wrap">
    <SCard variant="default" :width="160">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SText type="body" weight="bold">General</SText>
        <SText type="supporting" color="secondary">4 tasks due today</SText>
      </SStack>
    </SCard>
    <SCard variant="muted" :width="160">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SText type="body" weight="bold">Archived</SText>
        <SText type="supporting" color="secondary">No activity in 30 days</SText>
      </SStack>
    </SCard>
    <SCard variant="blue" :width="160">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SText type="body" weight="bold">Engineering</SText>
        <SText type="supporting" color="secondary">12 open issues</SText>
      </SStack>
    </SCard>
    <SCard variant="green" :width="160">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SText type="body" weight="bold">Marketing</SText>
        <SText type="supporting" color="secondary">3 campaigns active</SText>
      </SStack>
    </SCard>
    <SCard variant="orange" :width="160">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SText type="body" weight="bold">Urgent</SText>
        <SText type="supporting" color="secondary">2 items need review</SText>
      </SStack>
    </SCard>
    <SCard variant="purple" :width="160">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SText type="body" weight="bold">Design</SText>
        <SText type="supporting" color="secondary">5 drafts in progress</SText>
      </SStack>
    </SCard>
  </SStack>
</template>
