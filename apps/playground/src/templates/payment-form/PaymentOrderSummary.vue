<script setup lang="ts">
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Card} from '@syntrofic/core/Card';
import {Collapsible} from '@syntrofic/core/Collapsible';
import {Divider} from '@syntrofic/core/Divider';
import {Icon} from '@syntrofic/core/Icon';
import {Link} from '@syntrofic/core/Link';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {Thumbnail} from '@syntrofic/core/Thumbnail';
import {money, type paymentItems} from '../shared/checkoutData';
import {shellIcon} from '../shared/shellIcons';

type Item = (typeof paymentItems)[number];

defineProps<{
  items: Item[];
  rows: Array<{label: string; value: string}>;
  total: number;
}>();

const emit = defineEmits<{
  quantity: [id: string, value: number];
  remove: [item: Item];
  save: [];
}>();
</script>

<template>
  <aside aria-label="Order Summary">
    <Card :padding="5">
      <Collapsible trigger="Order Summary" default-is-open>
        <VStack :gap="4" :padding-block-start="2">
          <VStack v-for="item in items" :key="item.id" :gap="3">
            <HStack :gap="3" v-align="start">
              <Thumbnail :src="item.src" :alt="item.name" />
              <VStack :gap="1" class="payment-order__product">
                <HStack :gap="2" h-align="between" v-align="start" wrap="wrap">
                  <HStack :gap="2" v-align="center" wrap="wrap" class="payment-order__name">
                    <Text type="body" weight="medium">{{ item.name }}</Text>
                    <Badge v-if="item.isLimited" variant="green" label="LIMITED EDITION" />
                  </HStack>
                  <Text type="body" weight="bold" class="payment-order__price">{{ money(item.price) }}</Text>
                </HStack>
                <Text type="supporting" color="secondary">{{ item.variant }}</Text>
                <HStack :gap="2" v-align="center" wrap="wrap">
                  <NumberInput :label="`Quantity of ${item.name}`" is-label-hidden :value="item.qty"
                    :min="1" :max="10" is-integer-only :width="86"
                    @update:value="emit('quantity', item.id, $event ?? item.qty)" />
                  <Link type="supporting" :aria-label="`Remove ${item.name}`" @click="emit('remove', item)">Remove</Link>
                  <Link type="supporting" :aria-label="`Save ${item.name} for later`" @click="emit('save')">Save</Link>
                </HStack>
              </VStack>
            </HStack>
            <Divider />
          </VStack>
          <VStack :gap="3">
            <Text type="large" weight="bold">Order Total</Text>
            <VStack :gap="2">
              <HStack v-for="row in rows" :key="row.label" h-align="between" v-align="center">
                <Text type="body" color="secondary">{{ row.label }}</Text>
                <Text type="body">{{ row.value }}</Text>
              </HStack>
            </VStack>
            <Divider />
            <HStack h-align="between" v-align="center">
              <Text type="large" weight="bold">Total</Text>
              <Text type="large" weight="bold">{{ money(total) }}</Text>
            </HStack>
            <Banner status="info" title="Free shipping on orders over $300">
              <template #icon><Icon :icon="shellIcon('ShippingIcon')" size="sm" /></template>
            </Banner>
          </VStack>
        </VStack>
      </Collapsible>
    </Card>
  </aside>
</template>

<style scoped>
.payment-order__product { flex: 1; min-inline-size: 0; }
.payment-order__name { flex: 1 1 0; max-inline-size: 100%; }
.payment-order__price { margin-inline-start: auto; }
</style>
