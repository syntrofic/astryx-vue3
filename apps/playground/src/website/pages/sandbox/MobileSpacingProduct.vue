<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, ref} from 'vue';
import {AspectRatio} from '@syntrofic/core/AspectRatio';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Center} from '@syntrofic/core/Center';
import {Collapsible, CollapsibleGroup} from '@syntrofic/core/Collapsible';
import {Divider} from '@syntrofic/core/Divider';
import {Icon} from '@syntrofic/core/Icon';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {SelectableCard} from '@syntrofic/core/SelectableCard';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {MinusIcon, PlusIcon, StarIcon, StarIconSolid} from './mobileSpacingIcons';
import {
  COLORS, FINISHES, PRODUCT, PRODUCT_IMAGES, VIEWPORTS, fmt, getActiveProfile, getSemanticVariables,
  type Behavior, type MobileIntensity, type MobileTokenOverrides, type Viewport,
} from './mobileSpacingData';

const props = defineProps<{viewport: Viewport; spacingBase: number; behavior: Behavior;
  intensity: MobileIntensity; overrides: MobileTokenOverrides}>();
const thumbnails = PRODUCT_IMAGES.slice(1);
const thumb = ref(0);
const color = ref('snow');
const finish = ref('matte');
const quantity = ref<number | null>(1);
const style = computed(() => {
  const size = VIEWPORTS[props.viewport];
  return {...getSemanticVariables(getActiveProfile(props.spacingBase, props.viewport, props.behavior, props.intensity, props.overrides)),
    width: `${size.width}px`, height: `${size.height}px`};
});
const sections = [
  {id: 'composition', title: 'Composition', body: PRODUCT.composition},
  {id: 'delivery', title: 'Delivery & Returns', body: PRODUCT.deliveryReturns},
  {id: 'dimensions', title: 'Dimensions', body: PRODUCT.dimensions},
];
function changeQuantity(delta: number): void {
  quantity.value = Math.max(1, Math.min(10, (quantity.value ?? 1) + delta));
}
</script>

<template>
  <div class="spacing-product" :style="style" :class="{'spacing-product--desktop': viewport === 'desktop'}">
    <div class="spacing-product__page">
      <VStack :gap="4">
        <div class="spacing-product__layout">
          <div class="spacing-product__thumbnails">
            <AspectRatio v-for="(src, index) in thumbnails" :key="index" :ratio="1" class="spacing-product__thumbnail">
              <SelectableCard :label="`Product image ${index + 1}`" :is-selected="thumb === index"
                variant="transparent" :padding="0" width="100%" height="100%" @change="thumb = index">
                <img :src="src" :alt="`Product image ${index + 1}`" class="spacing-product__image" />
              </SelectableCard>
            </AspectRatio>
          </div>
          <div class="spacing-product__info">
            <VStack :gap="2">
              <Text type="display-2" as="h1">{{ PRODUCT.name }}</Text>
              <HStack :gap="1" v-align="center">
                <Icon v-for="index in 5" :key="index" :icon="index <= 4 ? StarIconSolid : StarIcon" size="sm" />
                <Text type="body" color="secondary">4.3 (128)</Text>
              </HStack>
              <HStack :gap="2" v-align="center">
                <Text type="large" weight="bold">{{ fmt(PRODUCT.price) }}</Text>
                <Text type="body" color="secondary" has-strikethrough>{{ fmt(PRODUCT.originalPrice) }}</Text>
                <Badge variant="error" label="Sale" />
              </HStack>
            </VStack>
            <Text type="large" weight="normal">{{ PRODUCT.description }}</Text>
            <VStack :gap="2">
              <Text type="label">Glaze</Text>
              <SegmentedControl v-model:value="color" label="Glaze">
                <SegmentedControlItem v-for="option in COLORS" :key="option.value" v-bind="option" />
              </SegmentedControl>
            </VStack>
            <VStack :gap="2">
              <Text type="label">Finish</Text>
              <SegmentedControl v-model:value="finish" label="Finish">
                <SegmentedControlItem v-for="option in FINISHES" :key="option.value" v-bind="option" />
              </SegmentedControl>
            </VStack>
            <VStack :gap="2">
              <Text type="label">Quantity</Text>
              <HStack :gap="1" v-align="center">
                <Button label="Decrease quantity" variant="ghost" is-icon-only :is-disabled="(quantity ?? 1) <= 1"
                  :on-click="() => changeQuantity(-1)"><template #icon><Icon :icon="MinusIcon" size="sm" /></template></Button>
                <Center :width="100">
                  <NumberInput v-model:value="quantity" label="Quantity" is-label-hidden :min="1" :max="10" is-integer-only />
                </Center>
                <Button label="Increase quantity" variant="ghost" is-icon-only :is-disabled="(quantity ?? 1) >= 10"
                  :on-click="() => changeQuantity(1)"><template #icon><Icon :icon="PlusIcon" size="sm" /></template></Button>
              </HStack>
            </VStack>
            <VStack :gap="2">
              <Button label="Add to Cart" variant="primary" size="lg" />
              <Button label="Buy it now" size="lg" />
            </VStack>
            <CollapsibleGroup type="multiple" :default-value="['composition']">
              <template v-for="section in sections" :key="section.id">
                <Divider />
                <Collapsible :value="section.id">
                  <template #trigger><Heading :level="3">{{ section.title }}</Heading></template>
                  <Text type="body">{{ section.body }}</Text>
                </Collapsible>
              </template>
              <Divider />
            </CollapsibleGroup>
          </div>
        </div>
      </VStack>
    </div>
  </div>
</template>

<style scoped>
.spacing-product {
  box-sizing: border-box; max-inline-size: 100%; margin-inline: auto; overflow: auto;
  border: 1px solid var(--color-border); border-radius: var(--radius-container);
  background: var(--color-background-card); box-shadow: var(--shadow-raised);
}
.spacing-product__page {
  min-height: 100%; box-sizing: border-box; overflow-wrap: break-word;
  padding-inline: var(--astryx-layout-padding-inline); padding-block: var(--astryx-layout-padding-block);
  background: var(--color-background-card);
}
.spacing-product__layout, .spacing-product__info, .spacing-product__thumbnails {
  display: grid; min-inline-size: 0; align-items: start;
}
.spacing-product__layout { gap: var(--astryx-mobile-section-gap); }
.spacing-product__thumbnails {
  grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--astryx-mobile-container-region-gap);
}
.spacing-product__thumbnail { min-width: 0; overflow: hidden; }
.spacing-product__image { display: block; width: 100%; height: 100%; object-fit: cover; }
.spacing-product__info {
  padding: var(--astryx-card-padding); gap: var(--astryx-mobile-container-region-gap);
}
.spacing-product--desktop .spacing-product__layout { grid-template-columns: minmax(0, 1.1fr) minmax(320px, 0.9fr); }
.spacing-product--desktop .spacing-product__info { position: sticky; top: var(--spacing-8); align-self: start; }
@media (max-width: 720px) {
  .spacing-product--desktop .spacing-product__layout { min-inline-size: 620px; }
}
</style>
