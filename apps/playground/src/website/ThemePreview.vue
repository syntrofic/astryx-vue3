<script setup lang="ts">
/**
 * Themes 页的实时主题预览 —— 官方 Station「Studio」电商模板的等价缩略版：
 * 商品卡 + 结账表单 + Studio AI 对话 + 库存表，全部由本仓库组件渲染，
 * 因此切换左侧主题时整块 UI 会真实换肤（颜色/圆角/字体随主题令牌变化）。
 */
import {h, ref} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {Divider} from '@syntrofic/core/Divider';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {Icon} from '@syntrofic/core/Icon';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {Selector} from '@syntrofic/core/Selector';
import {Table} from '@syntrofic/core/Table';
import {TextInput} from '@syntrofic/core/TextInput';

const props = defineProps<{themeName: string}>();

const CATALOG: Record<string, {name: string; price: string; note: string; badge?: string}[]> = {
  butter: [
    {name: 'Butter Croissant', price: '$8', note: 'Flaky, laminated layers.', badge: 'Fresh'},
    {name: 'Pancakes', price: '$12', note: 'Stacked tall with butter.', badge: 'Popular'},
    {name: 'Belgian Waffle', price: '$10', note: 'Deep pockets, pearl sugar.', badge: 'New'},
  ],
  neutral: [
    {name: 'Minimalist Watch', price: '$248', note: 'Clean design, everyday durability.', badge: 'New'},
    {name: 'Wireless Headphones', price: '$199', note: 'Immersive sound, all-day comfort.', badge: 'Popular'},
    {name: 'Canvas Backpack', price: '$96', note: 'Water-resistant, quiet profile.', badge: 'Limited'},
  ],
};

const products = props.themeName === 'butter' ? CATALOG.butter : CATALOG.neutral;
const productImages =
  props.themeName === 'butter'
    ? [
        '/website/themes/butter-watch.webp',
        '/website/themes/butter-headphones.webp',
        '/website/themes/butter-backpack.webp',
      ]
    : [
        '/website/themes/Neutral-Watch.jpg',
        '/website/themes/Neutral-Headphones.jpg',
        '/website/themes/Neutral-Backpack.jpg',
      ];

const email = ref('you@studio.com');
const shipping = ref('standard');
const country = ref('United States');
const saved = ref(true);

const inventory = [
  {id: '1', item: 'Minimalist Watch', available: 42, location: 'Aisle 3', tag: 'New'},
  {id: '2', item: 'Wireless Headphones', available: 128, location: 'Aisle 1', tag: 'Popular'},
  {id: '3', item: 'Canvas Backpack', available: 63, location: 'Aisle 2', tag: 'Limited'},
  {id: '4', item: 'Leather Wallet', available: 15, location: 'Aisle 4', tag: 'Leather'},
];
const inventoryColumns = [
  {key: 'item', header: 'Item'},
  {key: 'available', header: 'Available', align: 'end' as const},
  {key: 'location', header: 'Location'},
  {
    key: 'tag',
    header: 'Tags',
    renderCell: (item: {tag: string}) => h(Badge, {label: item.tag, variant: 'blue'}),
  },
];
</script>

<template>
  <div class="tp">
    <header class="tp__bar">
      <span class="tp__brand">Studio</span>
      <nav class="tp__nav" aria-label="Studio">
        <span>Shop</span><span>New In</span><span>Stories</span><span>Help</span>
      </nav>
      <HStack :gap="2" vAlign="center">
        <Icon icon="search" size="sm" />
        <Button label="Sign in" variant="primary" size="sm" />
      </HStack>
    </header>

    <div class="tp__hero">
      <Heading :level="1" :accessibility-level="1">Little joys,<br />everywhere you go</Heading>
      <Text type="body" color="secondary">
        We believe the smallest details are the ones that matter most. Turn an
        ordinary day into something worth remembering.
      </Text>
    </div>

    <div class="tp__products">
      <Card v-for="(product, index) in products" :key="product.name" :padding="0">
        <div class="tp__product">
          <div class="tp__product-image">
            <img :src="productImages[index]" :alt="product.name" />
            <span v-if="product.badge" class="tp__product-badge">{{ product.badge }}</span>
          </div>
          <VStack :gap="1" :padding="3">
            <Text type="body" weight="semibold">{{ product.name }}</Text>
            <Text type="supporting" color="secondary">{{ product.note }}</Text>
            <HStack :gap="2" vAlign="center">
              <Text type="body" weight="semibold">{{ product.price }}</Text>
              <Button label="Add to cart" variant="secondary" size="sm" />
            </HStack>
          </VStack>
        </div>
      </Card>
    </div>

    <div class="tp__split">
      <Card :padding="5">
        <VStack :gap="4">
          <Heading :level="2" :accessibility-level="2">Checkout</Heading>
          <TextInput v-model:value="email" label="Email" />
          <RadioList v-model:value="shipping" label="Shipping method" orientation="vertical">
            <RadioListItem label="Economy Shipping" description="Delivered in 5–7 business days" value="economy" />
            <RadioListItem label="Standard Shipping" description="Delivered in 3–5 business days" value="standard" />
            <RadioListItem label="Express Shipping" description="Delivered in 1–2 business days" value="express" />
          </RadioList>
          <Selector
            v-model:value="country"
            label="Country"
            :options="['United States', 'Canada', 'United Kingdom', 'Germany']" />
          <CheckboxInput v-model:value="saved" label="Securely save my information for 1-click checkout" />
          <Button label="Pay now" variant="primary" width="100%" />
        </VStack>
      </Card>

      <Card :padding="5">
        <VStack :gap="4">
          <HStack h-align="between" vAlign="center">
            <Heading :level="2" :accessibility-level="2">Studio AI</Heading>
            <Text type="supporting" color="secondary">Today</Text>
          </HStack>
          <VStack :gap="3">
            <div class="tp__bubble tp__bubble--user">Where's my order?</div>
            <div class="tp__bubble tp__bubble--ai">
              Your order #1043 shipped this morning from the Aisle 3 warehouse and
              is currently in transit with UPS. It's on track to arrive by end of
              day tomorrow.
            </div>
            <div class="tp__bubble tp__bubble--user">Can you show me the full details?</div>
            <div class="tp__bubble tp__bubble--ai">
              Here's everything I have on order #1043: Items — Minimalist Watch ·
              Linen Throw ($248). Shipping — UPS Ground ($12). Estimated arrival —
              tomorrow by 8pm (On time). Tracking — UPS 1Z 999 AA1 0123 4567 84.
            </div>
          </VStack>
          <Divider />
          <HStack :gap="2" wrap="wrap">
            <Button label="Reschedule delivery" variant="secondary" size="sm" />
            <Button label="Start a return" variant="secondary" size="sm" />
          </HStack>
          <div class="tp__ask">
            <Text type="supporting" color="secondary">Ask Studio AI…</Text>
            <span class="tp__send" aria-hidden="true">↑</span>
          </div>
        </VStack>
      </Card>
    </div>

    <div class="tp__split tp__split--bottom">
      <Card :padding="5">
        <HStack h-align="between" vAlign="center" :padding-block-end="4">
          <Heading :level="2" :accessibility-level="2">Inventory</Heading>
          <Button label="Add item" variant="primary" size="sm" />
        </HStack>
        <Table
          :data="inventory"
          :columns="inventoryColumns"
          id-key="id"
          density="compact"
          :dividers="'rows'" />
      </Card>
      <Card :padding="5">
        <VStack :gap="4">
          <Heading :level="2" :accessibility-level="2">Revenue</Heading>
          <HStack :gap="4" vAlign="end">
            <Heading :level="3" :accessibility-level="3">18K</Heading>
            <Text type="supporting" color="success">+12%</Text>
          </HStack>
          <Text type="supporting" color="secondary">Monthly revenue · Order growth</Text>
          <Divider />
          <VStack :gap="2">
            <HStack h-align="between">
              <Text type="supporting" color="secondary">Order #1043 · Placed</Text>
              <Text type="supporting" weight="semibold">+$248</Text>
            </HStack>
            <HStack h-align="between">
              <Text type="supporting" color="secondary">Order #1041 · Refunded</Text>
              <Text type="supporting" weight="semibold">−$89</Text>
            </HStack>
            <HStack h-align="between">
              <Text type="supporting" color="secondary">Order #1040 · Placed</Text>
              <Text type="supporting" weight="semibold">+$156</Text>
            </HStack>
          </VStack>
        </VStack>
      </Card>
    </div>
  </div>
</template>
