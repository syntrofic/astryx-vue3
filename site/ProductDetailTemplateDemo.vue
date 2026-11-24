<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { ref } from 'vue'
import { SAspectRatio, SBadge, SButton, SDisclosure, SDisclosureGroup, SNumberField, SRating, SSegment, SSeparator, SStack,
  SText, useToast } from '../src'
import fixtures from './astryx-offerings-data.json'

const data = fixtures['product-detail']
const product = data.PRODUCT
const active = ref(1)
const glaze = ref('snow')
const finish = ref('matte')
const quantity = ref<number | undefined>(1)
const disclosures = [
  { id: 'composition', label: 'Composition', content: product.composition },
  { id: 'delivery', label: 'Delivery & Returns', content: product.deliveryReturns },
  { id: 'dimensions', label: 'Dimensions', content: product.dimensions },
]
const toast = useToast()
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
function add() {
  const color = data.COLORS.find(item => item.value === glaze.value)?.label ?? glaze.value
  toast({ body: 'Demo: ' + (quantity.value ?? 1) + ' × ' + product.name + ' (' + color + ') would be added to the cart here', uniqueID: 'add-to-cart' })
}
</script>

<template>
  <main class="astryx-product">
    <div class="astryx-product-grid">
      <SStack direction="vertical" :gap="16">
        <SAspectRatio :ratio="1" class="astryx-product-image"><img :src="data.IMAGES[active]" :alt="product.name" /></SAspectRatio>
        <div class="astryx-product-gallery" role="group" aria-label="Product images">
          <button v-for="(image, index) in data.IMAGES.slice(1)" :key="index" type="button"
            :aria-label="'Show product image ' + (index + 1)" :aria-pressed="active === index + 1" @click="active = index + 1">
            <SAspectRatio :ratio="1"><img :src="image" alt="" /></SAspectRatio>
          </button>
        </div>
      </SStack>
      <SStack direction="vertical" :gap="20">
        <SStack direction="vertical" :gap="8">
          <SText type="display-2" as="h1">{{ product.name }}</SText>
          <SStack direction="horizontal" :gap="8" align="center">
            <SRating :model-value="4.3" :step="0.1" size="sm" readonly /><SText type="supporting">4.3 (128 reviews)</SText>
          </SStack>
          <SStack direction="horizontal" :gap="8" align="center">
            <SText type="large" weight="bold">{{ money.format(product.price) }}</SText>
            <SText type="body" color="secondary" strikethrough>{{ money.format(product.originalPrice) }}</SText>
            <SBadge tone="danger">Sale</SBadge>
          </SStack>
        </SStack>
        <SText type="large" weight="normal">{{ product.description }}</SText>
        <SStack direction="vertical" :gap="8" align="start">
          <SText type="label">Glaze</SText>
          <SSegment :model-value="glaze" label="Glaze" :items="data.COLORS" @update:model-value="glaze = $event ?? 'snow'" />
        </SStack>
        <SStack direction="vertical" :gap="8" align="start">
          <SText type="label">Finish</SText>
          <SSegment :model-value="finish" label="Finish" :items="data.FINISHES" @update:model-value="finish = $event ?? 'matte'" />
        </SStack>
        <SStack direction="vertical" :gap="8">
          <SText type="label">Quantity</SText>
          <SStack direction="horizontal" align="center" :gap="4">
            <SButton label="Decrease quantity" icon="minus" variant="ghost" icon-only :disabled="(quantity ?? 1) <= 1" @click="quantity = Math.max(1, (quantity ?? 1) - 1)" />
            <SNumberField v-model="quantity" :min="1" :max="10" :step="1" label="Quantity" hide-label style="width: 100px;" />
            <SButton label="Increase quantity" icon="plus" variant="ghost" icon-only :disabled="(quantity ?? 1) >= 10" @click="quantity = Math.min(10, (quantity ?? 1) + 1)" />
          </SStack>
        </SStack>
        <SStack direction="vertical" :gap="8">
          <SButton label="Add to Cart" variant="primary" size="lg" @click="add" />
          <SButton label="Buy it now" variant="secondary" size="lg"
            @click="toast({ body: 'Demo: checkout for ' + product.name + ' would start here', uniqueID: 'buy-now' })" />
        </SStack>
        <SDisclosureGroup label="Product information" :default-value="['composition']" multiple dividers>
          <SDisclosure v-for="section in disclosures" :key="section.id" :value="section.id" :title="section.label" :heading-level="2">
            <SText type="body">{{ section.content }}</SText>
          </SDisclosure>
        </SDisclosureGroup>
      </SStack>
    </div>
  </main>
</template>

<style scoped>
.astryx-product { padding: var(--sy-astryx-spacing-6); container: astryx-product / inline-size; }
.astryx-product-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: var(--sy-astryx-spacing-8); }
.astryx-product-gallery { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px; }
.astryx-product-gallery button {
  display: block; padding: 2px; min-width: 0; overflow: clip; background: transparent; cursor: pointer;
  border: 1px solid transparent; border-radius: var(--sy-astryx-radius-element);
}
.astryx-product-gallery button[aria-pressed='true'] { border-color: var(--sy-accent); }
.astryx-product-image { overflow: clip; border-radius: var(--sy-astryx-radius-container); }
.astryx-product img { display: block; width: 100%; height: 100%; object-fit: cover; }
@container astryx-product (max-width: 680px) { .astryx-product-grid { grid-template-columns: minmax(0, 1fr); } }
</style>
