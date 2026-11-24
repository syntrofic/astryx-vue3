<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { computed, ref, watch } from 'vue'
import { SAspectRatio, SBadge, SBanner, SBrandTheme, SButton, SCard, SCenter, SChatComposerInput, SChatMessage,
  SCheckbox, SDialog, SDropdown, SGrid, SHeading, SIcon, SInput, SItem, SLink, SNavbar, SNumberField, SRadio, SRadioGroup,
  SScrollableArea, SSelectableCard, SSelect, SSeparator, SStack, STable, SText, useToast,
  type AnnotationTone, type BrandMode, type BrandTheme, type TableColumn, type TableKey } from '../src'
import fixtures from './astryx-identity-data.json'
import themeFixtures from './astryx-theme-showcase-content.json'

const props = defineProps<{ theme?: BrandTheme; mode?: BrandMode }>()
const data = fixtures['theme-showcase']
interface InventoryRow {
  id: string; name: string; meta: string; available: number; location: string
  tags: { label: string; variant: string }[]; imageKey: string; selected: boolean
}
interface ThemeShowcaseFixture {
  images: Record<string, string>
  products: { name: string; description: string; badge: string; badgeVariant: string }[]
  inventory: InventoryRow[]
}
const themeContent = computed(() => (themeFixtures as Record<string, ThemeShowcaseFixture>)[props.theme?.id ?? ''])
const products = computed(() => themeContent.value?.products ?? data.DEFAULT_PRODUCTS)
const inventoryRows = computed<InventoryRow[]>(() => themeContent.value?.inventory ?? data.DEFAULT_INVENTORY)
const themePhotos: Record<string, Record<string, string>> = {
  neutral: { watch: '/astryx-assets/hero/neutral-watch.webp', headphones: '/astryx-assets/hero/neutral-headphones.webp', backpack: '/astryx-assets/hero/neutral-backpack.webp' },
  matcha: { watch: '/astryx-assets/hero/matcha-watch.webp', headphones: '/astryx-assets/hero/matcha-headphones.webp', backpack: '/astryx-assets/hero/matcha-tumbler.webp' },
  butter: { watch: '/astryx-assets/hero/butter-watch.webp', headphones: '/astryx-assets/hero/butter-headphones.webp', backpack: '/astryx-assets/hero/butter-backpack.webp' },
  gothic: { watch: '/astryx-assets/hero/gothic-watch.webp', headphones: '/astryx-assets/hero/gothic-headphones.webp', backpack: '/astryx-assets/hero/gothic-backpack.webp' },
  y2k: { watch: '/astryx-assets/hero/y2k-watch.webp', headphones: '/astryx-assets/hero/y2k-headphones.webp', backpack: '/astryx-assets/hero/y2k-backpack.webp' },
}
const sourceImages = computed(() => ({ ...data.DEFAULT_IMAGES, ...themePhotos[props.theme?.id ?? ''], ...themeContent.value?.images }))
const nav = ['Shop', 'New In', 'Stories', 'Help'].map(label => ({ id: label, label, href: '#' }))
const actions = [{ id: 'Search', icon: 'search' }, { id: 'Account', icon: 'user' }, { id: 'Cart', icon: 'template:shopping-bag' }]
const toast = useToast()
const signIn = ref(false)
const accountEmail = ref('')
const password = ref('')
function openSignIn() {
  accountEmail.value = ''
  password.value = ''
  signIn.value = true
}
const quantities = ref<(number | undefined)[]>([1, 1, 1])
const added = ref([false, false, false])
const email = ref('')
const shipping = ref('economy')
const delivery = [
  { value: 'economy', label: 'Economy Shipping', description: 'Delivered in 5–7 business days', price: '$12.00' },
  { value: 'standard', label: 'Standard Shipping', description: 'Delivered in 3–5 business days', price: '$16.00' },
  { value: 'express', label: 'Express Shipping', description: 'Delivered in 1–2 business days', price: '$24.00' },
]
const payment = ref('card')
const ways = [{ id: 'card', label: 'Card', icon: 'template:credit-card' }, { id: 'apple', label: 'Apple Pay', icon: 'template:device-phone-mobile' },
  { id: 'google', label: 'Google Pay', icon: 'template:wallet' }]
const card = ref('')
const expiry = ref('')
const cvc = ref('')
const country = ref('us')
const countries = [
  { value: 'us', label: 'United States' }, { value: 'ca', label: 'Canada' }, { value: 'uk', label: 'United Kingdom' },
  { value: 'de', label: 'Germany' }, { value: 'jp', label: 'Japan' }, { value: 'au', label: 'Australia' },
]
const save = ref(true)
const paymentPreview = ref(false)
const draft = ref('')
const messages = ref<{ id: number; text: string }[]>([])
function send() {
  const text = draft.value.trim()
  if (!text) return
  messages.value.push({ id: messages.value.length + 1, text })
  draft.value = ''
}
const selected = ref<TableKey[]>(inventoryRows.value.filter(row => row.selected).map(row => row.id))
watch(() => props.theme?.id, () => { selected.value = inventoryRows.value.filter(row => row.selected).map(row => row.id) })
const filter = ref('')
const category = ref<string>()
const location = ref<string>()
const tag = ref<string>()
const options = (values: string[]) => [...new Set(values)].map(label => ({ value: label, label }))
const categories = computed(() => options(inventoryRows.value.map(row => 'category' in row ? String(row.category) : row.location)))
const locations = computed(() => options(inventoryRows.value.map(row => row.location)))
const tags = computed(() => options(inventoryRows.value.flatMap(row => row.tags.map(item => item.label))))
const rows = computed(() => inventoryRows.value.filter(row =>
  (!filter.value || (row.name + ' ' + row.meta).toLowerCase().includes(filter.value.toLowerCase()))
  && (!category.value || category.value === row.category)
  && (!location.value || location.value === row.location)
  && (!tag.value || row.tags.some(item => item.label === tag.value))))
const columns: TableColumn<InventoryRow>[] = [
  { key: 'name', label: 'Item', rowHeader: true, value: row => row.name, sortable: true },
  { key: 'available', label: 'Available', value: row => row.available, sortable: true },
  { key: 'location', label: 'Location', value: row => row.location, sortable: true },
  { key: 'tags', label: 'Tags', value: row => row.tags.map(item => item.label).join(', ') },
  { key: 'actions', label: 'Actions', value: () => '' },
]
const stock = computed(() => inventoryRows.value.filter(row => row.available < 25).length)
const compactCurrency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0, signDisplay: 'always' })
</script>

<template>
  <component :is="theme ? SBrandTheme : 'div'" v-bind="theme ? { theme, mode } : {}" class="astryx-store">
    <SNavbar brand="Studio" brand-href="#" label="Theme preview navigation" :items="nav" default-current="Shop" centered>
      <template #end>
        <SStack direction="horizontal" :gap="4" align="center">
          <SButton v-for="item in actions" :key="item.id" :label="item.id" :icon="item.icon" icon-only variant="ghost"
            :tooltip="item.id" @click="item.id === 'Account' ? openSignIn() : toast({ body: item.id + ' would open here' })" />
          <SButton label="Sign in" @click="openSignIn" />
        </SStack>
      </template>
    </SNavbar>
    <SStack direction="vertical" :gap="32" :padding="24">
      <SCenter>
        <SStack direction="vertical" :gap="40" :max-width="880" width="100%">
          <SStack direction="vertical" :gap="16" align="center">
            <SHeading :level="1" type="display-2" color="accent" align="center">Little joys,<br />everywhere you go</SHeading>
            <SText type="body" color="secondary" align="center">We believe the smallest details are the ones that matter most. Turn an ordinary day into something worth remembering.</SText>
          </SStack>
          <SGrid :min-column-width="200" :gap="16">
            <SCard v-for="(product, index) in products" :key="product.name" :padding="0" class="store-product">
              <SAspectRatio :ratio="1"><img :src="sourceImages[data.PRODUCT_IMAGE_KEYS[index]]" :alt="product.name" /></SAspectRatio>
              <SStack direction="vertical" :gap="8" align="center" :padding="16">
                <SBadge :tone="product.badgeVariant as AnnotationTone">{{ product.badge }}</SBadge>
                <SHeading :level="2" align="center">{{ product.name }}</SHeading>
                <SText type="supporting" align="center">{{ product.description }}</SText>
                <SStack direction="horizontal" :gap="8" align="center" justify="center" wrap>
                  <SNumberField :model-value="quantities[index]" label="Quantity" hide-label :min="1" :max="99" size="sm"
                    style="width: 72px;" @update:model-value="quantities[index] = $event; added[index] = false" />
                  <SButton :label="added[index] ? 'Added to cart' : 'Add to cart'" variant="secondary" size="sm" @click="added[index] = true" />
                </SStack>
              </SStack>
            </SCard>
          </SGrid>
        </SStack>
      </SCenter>
      <div class="store-panels">
        <SCard :padding="20">
          <SStack direction="vertical" :gap="16">
            <SHeading :level="2">Checkout</SHeading>
            <SInput v-model="email" type="email" label="Email" placeholder="you@studio.com" size="lg" />
            <SRadioGroup v-model="shipping" label="Shipping method" description="Delivery time may vary based on location and availability.">
              <SRadio v-for="item in delivery" :key="item.value" :value="item.value" :label="item.label" :description="item.description">
                <template #end><SText type="body" weight="bold">{{ item.price }}</SText></template>
              </SRadio>
            </SRadioGroup>
            <SText type="label">Payment method</SText>
            <SGrid :columns="3" :gap="8">
              <SSelectableCard v-for="item in ways" :key="item.id" :label="'Pay with ' + item.label" :model-value="payment === item.id"
                :padding="12" @update:model-value="payment = item.id">
                <SStack direction="vertical" :gap="4" align="center">
                  <SIcon :name="item.icon" /><SText type="supporting" weight="bold" align="center">{{ item.label }}</SText>
                </SStack>
              </SSelectableCard>
            </SGrid>
            <SInput v-model="card" label="Card number" placeholder="1234 1234 1234 1234" start-icon="template:credit-card" size="lg" />
            <SGrid :columns="2" :gap="8">
              <SInput v-model="expiry" label="Expiry" placeholder="MM / YY" size="lg" />
              <SInput v-model="cvc" label="CVC" placeholder="123" size="lg" />
            </SGrid>
            <SSelect v-model="country" label="Country" :options="countries" size="lg" />
            <SCheckbox v-model="save" label="Securely save my information for 1-click checkout" description="Pay faster on Studio and everywhere Link is accepted." />
            <SBanner v-if="paymentPreview" tone="info" title="Payment preview only" description="No payment is submitted or saved." />
            <SButton label="Pay now" size="lg" icon="template:lock-closed" @click="paymentPreview = true" />
          </SStack>
        </SCard>
        <SCard :padding="0" class="store-chat">
          <SStack direction="vertical" :gap="12" :padding="16">
            <SStack direction="horizontal" justify="between" align="center" :gap="8">
              <SHeading :level="2">Studio AI</SHeading>
              <SStack direction="horizontal" :gap="4">
                <SButton label="Export conversation" icon="template:arrow-down-tray" variant="ghost" size="sm" icon-only
                  @click="toast({ body: 'Demo: the conversation would export here' })" />
                <SButton label="Close chat" icon="close" variant="ghost" size="sm" icon-only @click="toast({ body: 'Demo: the chat would close here' })" />
              </SStack>
            </SStack>
            <SSeparator />
            <SScrollableArea label="Conversation" :height="300" overscroll="contain">
              <SChatMessage author="Studio AI" source="Hi! How can I help you with your Studio order today?" />
              <SChatMessage v-for="message in messages" :key="message.id" message-role="user" :source="message.text" bubble />
            </SScrollableArea>
            <SStack direction="horizontal" :gap="4" justify="center" wrap>
              <SButton v-for="question in data.SUGGESTED_QUESTIONS" :key="question" :label="question" variant="secondary" size="sm" @click="draft = question" />
            </SStack>
            <SStack direction="horizontal" :gap="8" align="end">
              <SChatComposerInput v-model="draft" label="Message Studio AI" placeholder="Ask anything…" style="flex: 1;" @submit="send" />
              <SButton label="Send" icon="template:arrow-up" icon-only :disabled="!draft.trim()" @click="send" />
            </SStack>
          </SStack>
        </SCard>
      </div>
      <div class="store-data">
        <SCard :padding="0" class="store-inventory">
          <SStack direction="horizontal" justify="between" align="center" :padding="16" wrap>
            <SHeading :level="2">Inventory</SHeading>
            <SButton label="Add item" icon="plus" size="sm" @click="toast({ body: 'Demo: a new item form would open here' })" />
          </SStack>
          <SSeparator />
          <SStack direction="horizontal" :gap="8" align="end" :padding="16" wrap>
            <SInput v-model="filter" label="Search inventory" placeholder="Type and hit enter…" start-icon="search" hide-label clearable />
            <SSelect v-model="category" label="Categories" placeholder="Categories" :options="categories" clearable hide-label size="sm" />
            <SSelect v-model="location" label="Locations" placeholder="Locations" :options="locations" clearable hide-label size="sm" />
            <SSelect v-model="tag" label="Tags" placeholder="Tags" :options="tags" clearable hide-label size="sm" />
            <SBadge tone="warning">{{ stock }} low stock</SBadge>
          </SStack>
          <STable v-model:selected="selected" label="Inventory" :rows="rows" :columns="columns" :row-key="row => row.id" selection-mode="multiple">
            <template #cell="{ row, column, value }">
              <SItem v-if="column.key === 'name'" :label="row.name" :description="row.meta">
                <template #start><img class="store-thumbnail" :src="sourceImages[row.imageKey]" alt="" /></template>
              </SItem>
              <SStack v-else-if="column.key === 'tags'" direction="horizontal" :gap="4" wrap>
                <SBadge v-for="item in row.tags" :key="item.label" :tone="item.variant as AnnotationTone">{{ item.label }}</SBadge>
              </SStack>
              <SDropdown v-else-if="column.key === 'actions'" label="Actions" :items="['View item', 'Edit item', 'Duplicate'].map(label => ({ id: label, label }))"
                @action="toast({ body: $event + ' · ' + row.name })" />
              <span v-else>{{ value }}</span>
            </template>
          </STable>
        </SCard>
        <SCard :padding="20">
          <SStack direction="vertical" :gap="12">
            <SHeading :level="2">Revenue</SHeading>
            <SGrid :columns="2" :gap="12">
              <SStack direction="vertical"><SText type="large" weight="bold">18K</SText><SText type="supporting">Monthly revenue</SText></SStack>
              <SStack direction="vertical"><SText type="large" weight="bold">+12%</SText><SText type="supporting">Order growth</SText></SStack>
            </SGrid>
            <SSeparator />
            <SStack direction="horizontal" justify="between" align="center">
              <SHeading :level="3">Activity</SHeading><SLink href="#">See all</SLink>
            </SStack>
            <SScrollableArea label="Recent order activity" :height="260">
              <SItem v-for="entry in data.ACTIVITY" :key="entry.id" :label="entry.label" :description="entry.detail"
                :icon="entry.kind === 'refund' ? 'template:banknotes' : 'template:shopping-bag'">
                <template #end><SText type="label">{{ compactCurrency.format(entry.amount) }}</SText></template>
              </SItem>
            </SScrollableArea>
          </SStack>
        </SCard>
      </div>
    </SStack>
    <SDialog v-model:open="signIn" title="Sign in" :width="400" show-close-button>
      <SStack direction="vertical" :gap="12">
        <SInput v-model="accountEmail" type="email" label="Email" placeholder="you@studio.com" />
        <SInput v-model="password" type="password" label="Password" placeholder="Enter your password" />
        <SStack direction="horizontal" :gap="8" justify="end">
          <SButton label="Cancel" variant="secondary" @click="signIn = false" /><SButton label="Sign in" @click="signIn = false" />
        </SStack>
      </SStack>
    </SDialog>
  </component>
</template>

<style scoped>
.astryx-store { min-width: 0; container: astryx-store / inline-size; }
.store-product, .store-inventory { min-width: 0; overflow: clip; }
.store-product img { display: block; width: 100%; height: 100%; object-fit: cover; }
.store-panels { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.store-data { display: grid; grid-template-columns: minmax(0, 1fr) minmax(16rem, 18rem); gap: 16px; }
.store-thumbnail { width: 32px; height: 32px; border-radius: var(--sy-astryx-radius-element); object-fit: cover; }
@container astryx-store (max-width: 850px) { .store-data { grid-template-columns: minmax(0, 1fr); } }
@container astryx-store (max-width: 620px) { .store-panels { grid-template-columns: minmax(0, 1fr); } }
</style>
