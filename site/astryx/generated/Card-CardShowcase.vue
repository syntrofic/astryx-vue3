<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SHeading, SStack, SText } from '../../../src'

</script>

<template>
  <SCard :width="320">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SHeading :level="4">Card title</SHeading>
      <SText type="body" color="secondary">Cards group related content with a border and background. Use them for profiles, settings panels, or data summaries.</SText>
    </SStack>
  </SCard>
</template>
