<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SClickableCard, SHeading, SStack, SText, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SClickableCard label="Product" href="#" :width="320">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SHeading :level="4">Wireless Headphones</SHeading>
        <SText type="body" color="secondary">$79.99</SText>
      </SStack>
      <SButton label="Add to cart" variant="primary" @click="showToast({&quot;body&quot;:&quot;Demo: Wireless Headphones would be added to your cart here&quot;})" />
    </SStack>
  </SClickableCard>
</template>
