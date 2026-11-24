<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SStack, SStackItem, SText } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center" width="100%" style="max-width: 500px">
    <SStackItem size="static">
      <SCard padding="var(--sy-astryx-spacing-3)">
        <SText type="supporting" color="secondary">Static Width</SText>
      </SCard>
    </SStackItem>
    <SStackItem size="fill">
      <SCard padding="var(--sy-astryx-spacing-3)">
        <SText type="supporting" color="secondary">Fills remaining space</SText>
      </SCard>
    </SStackItem>
    <SStackItem size="static">
      <SCard padding="var(--sy-astryx-spacing-3)">
        <SText type="supporting" color="secondary">Static Width</SText>
      </SCard>
    </SStackItem>
  </SStack>
</template>
