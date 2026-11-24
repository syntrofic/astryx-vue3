<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SDisclosure, SDisclosureGroup, SStack, SText } from '../../../src'

</script>

<template>
  <SDisclosureGroup label="Sections" :multiple="false" default-value="shipping">
    <SStack gap="var(--sy-astryx-spacing-2)" width="100%" :max-width="420">
      <SCard>
        <SDisclosure value="shipping">
          <SText type="body" color="secondary">Standard delivery takes 3–5 business days and is free over $50. Express is next business day if you order before 2pm.</SText>
          <template #title>
            Shipping
          </template>
        </SDisclosure>
      </SCard>
      <SCard>
        <SDisclosure value="returns">
          <SText type="body" color="secondary">30 days from delivery, unused and in the original packaging. Return shipping is on us for anything that arrived damaged or was not what you ordered.</SText>
          <template #title>
            Returns
          </template>
        </SDisclosure>
      </SCard>
      <SCard>
        <SDisclosure value="payment">
          <SText type="body" color="secondary">All major cards, PayPal, and bank transfer. Cards are charged when the order ships, not when it is placed.</SText>
          <template #title>
            Payment
          </template>
        </SDisclosure>
      </SCard>
    </SStack>
  </SDisclosureGroup>
</template>
