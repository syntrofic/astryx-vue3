<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SSection, SSeparator, SStack, SText } from '../../../src'

</script>

<template>
  <SSection variant="transparent" width="100%">
    <SCard :width="400" max-width="100%">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
        <SText type="label">Order Summary</SText>
        <SStack direction="horizontal" h-align="between">
          <SText type="body">3 items</SText>
          <SText type="body">$127.00</SText>
        </SStack>
        <SSeparator :full-bleed="true" />
        <SStack direction="horizontal" h-align="between">
          <SText type="body">Shipping</SText>
          <SText type="body">$7.99</SText>
        </SStack>
        <SStack direction="horizontal" h-align="between">
          <SText type="body">Tax</SText>
          <SText type="body">$10.16</SText>
        </SStack>
        <SSeparator :full-bleed="true" />
        <SStack direction="horizontal" h-align="between">
          <SText type="label">Total</SText>
          <SText type="label">$145.15</SText>
        </SStack>
      </SStack>
    </SCard>
  </SSection>
</template>
