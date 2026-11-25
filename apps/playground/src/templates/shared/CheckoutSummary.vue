<script setup lang="ts">
import {Banner} from '@syntrofic/core/Banner';
import {Badge} from '@syntrofic/core/Badge';
import {Card} from '@syntrofic/core/Card';
import {Collapsible} from '@syntrofic/core/Collapsible';
import {Divider} from '@syntrofic/core/Divider';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {Thumbnail} from '@syntrofic/core/Thumbnail';
import {money, type CART_ITEMS} from './checkoutData';

type Item = (typeof CART_ITEMS)[number];
defineProps<{
  items: Item[];
  itemCount?: number;
  rows: {label: string; value: string}[];
  total: number;
  note?: string;
  collapsible?: boolean;
  initiallyOpen?: boolean;
  title?: string;
}>();
</script>

<template>
  <Card :padding="5">
    <component :is="collapsible ? Collapsible : 'div'"
      v-bind="collapsible ? {trigger: `${title ?? 'Order summary'} · ${money(total)}`, defaultIsOpen: initiallyOpen} : {}">
      <VStack :gap="4" class="checkout-summary">
        <HStack v-if="!collapsible" :gap="2" h-align="between" v-align="center">
          <Text type="label">{{ title ?? 'Order summary' }}</Text>
          <Badge v-if="itemCount !== undefined" variant="neutral" :label="`${itemCount} item${itemCount === 1 ? '' : 's'}`" />
        </HStack>
        <VStack :gap="3">
          <HStack v-for="item in items" :key="item.id" :gap="3" v-align="start">
            <Thumbnail :src="item.src" :alt="item.name" />
            <VStack :gap="0.5" class="checkout-summary__product">
              <HStack :gap="2" h-align="between" v-align="start">
                <Text type="body" weight="medium">{{ item.name }}</Text>
                <Text type="body" weight="bold">{{ money(item.price * item.qty) }}</Text>
              </HStack>
              <Text type="supporting" color="secondary">{{ item.variant }} · Qty {{ item.qty }}</Text>
              <Badge v-if="item.isLimited && $slots.actions" label="LIMITED EDITION" />
              <slot name="actions" :item="item" />
            </VStack>
          </HStack>
        </VStack>
        <Divider />
        <VStack :gap="2">
          <HStack v-for="row in rows" :key="row.label" h-align="between" v-align="center">
            <Text type="body" color="secondary">{{ row.label }}</Text>
            <Text type="body">{{ row.value }}</Text>
          </HStack>
          <Divider />
          <HStack h-align="between" v-align="center">
            <Text type="large" weight="bold">Total</Text>
            <Text type="large" weight="bold">{{ money(total) }}</Text>
          </HStack>
        </VStack>
        <Banner v-if="note" status="info" :title="note" />
      </VStack>
    </component>
  </Card>
</template>

<style scoped>
.checkout-summary__product { flex: 1; min-inline-size: 0; }
</style>
