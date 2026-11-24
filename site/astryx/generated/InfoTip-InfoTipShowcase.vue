<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SInfoTip, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-1)" align="center">
      <SText type="label" color="secondary">Rolling average</SText>
      <SInfoTip label="About this metric">
        <template #default>
          30-day rolling average, recomputed nightly.
        </template>
      </SInfoTip>
    </SStack>
    <SText type="display-3">1,284</SText>
  </SStack>
</template>
