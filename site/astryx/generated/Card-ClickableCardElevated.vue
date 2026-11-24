<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SClickableCard, SHeading, SStack, SText } from '../../../src'

</script>

<template>
  <SClickableCard label="Open report" href="#" elevation="med" :width="320">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SHeading :level="4">Quarterly report</SHeading>
      <SText type="body" color="secondary">A raised shadow signals the whole card is clickable, lifting it above the surrounding content.</SText>
    </SStack>
  </SClickableCard>
</template>
