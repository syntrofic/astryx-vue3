<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, defineComponent, h, ref} from 'vue';
import {AspectRatio} from '@syntrofic/core/AspectRatio';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Center} from '@syntrofic/core/Center';
import {Collapsible, CollapsibleGroup} from '@syntrofic/core/Collapsible';
import {Divider} from '@syntrofic/core/Divider';
import {Grid} from '@syntrofic/core/Grid';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {SelectableCard} from '@syntrofic/core/SelectableCard';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';
import {money} from '../shared/checkoutData';
import GalleryPhoto from '../shared/GalleryPhoto.vue';
import {COLORS, FINISHES, IMAGES, PRODUCT} from '../shared/productData';
import {shellIcon} from '../shared/shellIcons';

const selected = ref(0);
const color = ref('snow');
const finish = ref('matte');
const quantity = ref<number | null>(1);
const toast = useToast();
const thumbnails = IMAGES.slice(1);
const hero = computed(() => thumbnails[selected.value] ?? IMAGES[0]);
const glaze = computed(() => COLORS.find(option => option.value === color.value)?.label ?? color.value);
const specifications = [
  {value: 'composition', label: 'Composition', text: PRODUCT.composition},
  {value: 'delivery', label: 'Delivery & Returns', text: PRODUCT.deliveryReturns},
  {value: 'dimensions', label: 'Dimensions', text: PRODUCT.dimensions},
];

const RemoveIcon = defineComponent({
  setup: () => () => h('svg', {viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': 2, 'stroke-linecap': 'round'}, [h('path', {d: 'M5 12h14'})]),
});
function adjust(delta: number): void {
  quantity.value = Math.max(1, Math.min(10, (quantity.value ?? 1) + delta));
}
function addToCart(): void {
  toast({
    body: `Demo: ${quantity.value ?? 1} × ${PRODUCT.name} (${glaze.value}) would be added to the cart here`,
    uniqueID: 'add-to-cart',
  });
}
function buyNow(): void {
  toast({body: `Demo: checkout for ${PRODUCT.name} would start here`, uniqueID: 'buy-now'});
}
</script>

<template>
  <Layout height="fill" :content-width="1200">
    <template #content>
      <LayoutContent role="region" aria-label="Product detail" :padding="6">
        <Grid :columns="{minWidth: 320, max: 2, repeat: 'fit'}" :gap="5">
          <VStack :gap="3">
            <GalleryPhoto :ratio="4 / 5" :src="hero" :alt="PRODUCT.name" />
            <Grid :columns="3" :gap="2">
              <AspectRatio v-for="(src, index) in thumbnails" :key="index" :ratio="1">
                <SelectableCard :label="`Product image ${index + 1}`" :is-selected="selected === index"
                  variant="transparent" :padding="0" width="100%" height="100%"
                  @update:is-selected="selected = index">
                  <img class="product-detail__thumbnail" :src="src" alt="" loading="lazy" />
                </SelectableCard>
              </AspectRatio>
            </Grid>
          </VStack>
          <VStack :gap="5" class="product-detail__info">
            <VStack :gap="2">
              <Text type="display-2" as="h1">{{ PRODUCT.name }}</Text>
              <HStack :gap="1" v-align="center" aria-label="4.3 out of 5, 128 reviews">
                <Icon v-for="index in 5" :key="index" :icon="shellIcon('StarIcon')" size="sm"
                  :class="{'product-detail__star--filled': index <= 4}" />
                <Text type="body" color="secondary">4.3 (128)</Text>
              </HStack>
              <HStack :gap="2" v-align="center">
                <Text type="large" weight="bold">{{ money(PRODUCT.price) }}</Text>
                <Text type="body" color="secondary" has-strikethrough>{{ money(PRODUCT.originalPrice) }}</Text>
                <Badge variant="error" label="Sale" />
              </HStack>
            </VStack>
            <Text type="large" weight="normal">{{ PRODUCT.description }}</Text>
            <VStack :gap="2" h-align="start">
              <Text type="label">Glaze</Text>
              <SegmentedControl v-model:value="color" label="Glaze">
                <SegmentedControlItem v-for="option in COLORS" :key="option.value" v-bind="option" />
              </SegmentedControl>
            </VStack>
            <VStack :gap="2" h-align="start">
              <Text type="label">Finish</Text>
              <SegmentedControl v-model:value="finish" label="Finish">
                <SegmentedControlItem v-for="option in FINISHES" :key="option.value" v-bind="option" />
              </SegmentedControl>
            </VStack>
            <VStack :gap="2">
              <Text type="label">Quantity</Text>
              <HStack :gap="1" v-align="center">
                <Button label="Decrease quantity" variant="ghost" is-icon-only :is-disabled="(quantity ?? 1) <= 1" @click="adjust(-1)">
                  <template #icon><Icon :icon="RemoveIcon" size="sm" /></template>
                </Button>
                <Center :width="100">
                  <NumberInput v-model:value="quantity" label="Quantity" is-label-hidden :min="1" :max="10" is-integer-only />
                </Center>
                <Button label="Increase quantity" variant="ghost" is-icon-only :is-disabled="(quantity ?? 1) >= 10" @click="adjust(1)">
                  <template #icon><Icon :icon="shellIcon('AddIcon')" size="sm" /></template>
                </Button>
              </HStack>
            </VStack>
            <VStack :gap="2">
              <Button label="Add to Cart" variant="primary" size="lg" @click="addToCart" />
              <Button label="Buy it now" size="lg" @click="buyNow" />
            </VStack>
            <CollapsibleGroup type="multiple" :default-value="['composition']">
              <Divider />
              <template v-for="item in specifications" :key="item.value">
                <Collapsible :value="item.value" :trigger="item.label">
                  <Text type="body">{{ item.text }}</Text>
                </Collapsible>
                <Divider />
              </template>
            </CollapsibleGroup>
          </VStack>
        </Grid>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.product-detail__info { position: sticky; inset-block-start: var(--spacing-8); align-self: start; }
.product-detail__thumbnail { display: block; inline-size: 100%; block-size: 100%; object-fit: cover; }
.product-detail__star--filled { fill: currentColor; }
</style>
