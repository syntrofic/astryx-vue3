<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBadge, SCard, SStack, SText, SVisuallyHidden } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)" h-align="start">
    <SText type="supporting" color="secondary">The layout makes this group obvious to sighted users. A hidden heading gives screen-reader users the same landmark to jump to.</SText>
    <SVisuallyHidden as="h2">Build status</SVisuallyHidden>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SCard variant="muted" padding="var(--sy-astryx-spacing-3)">
        <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
          <SText type="body">astryx-core</SText>
          <SBadge label="Passing" tone="success" />
        </SStack>
      </SCard>
      <SCard variant="muted" padding="var(--sy-astryx-spacing-3)">
        <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
          <SText type="body">astryx-charts</SText>
          <SBadge label="Failing" tone="danger" />
        </SStack>
      </SCard>
      <SCard variant="muted" padding="var(--sy-astryx-spacing-3)">
        <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
          <SText type="body">astryx-cli</SText>
          <SBadge label="Passing" tone="success" />
        </SStack>
      </SCard>
    </SStack>
  </SStack>
</template>
