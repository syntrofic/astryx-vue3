<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SHeading, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)">
    <SCard :width="270" variant="muted">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
        <SHeading :level="3">Tip</SHeading>
        <SText type="body" color="secondary">Use the muted variant for callouts or supplementary information.</SText>
      </SStack>
    </SCard>
    <SCard :width="270" variant="muted">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
        <SHeading :level="3">Note</SHeading>
        <SText type="body" color="secondary">Muted cards work well in sidebars or help panels.</SText>
      </SStack>
    </SCard>
  </SStack>
</template>
