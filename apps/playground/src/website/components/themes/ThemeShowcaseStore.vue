<script setup lang="ts">
import {computed, ref} from 'vue';
import {AspectRatio} from '@syntrofic/core/AspectRatio';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Dialog} from '@syntrofic/core/Dialog';
import {Grid} from '@syntrofic/core/Grid';
import {Icon} from '@syntrofic/core/Icon';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {Section} from '@syntrofic/core/Section';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {TopNav, TopNavHeading, TopNavItem} from '@syntrofic/core/TopNav';
import {shellIcon} from '../../../templates/shared/shellIcons';
import ShowcaseChat from './ShowcaseChat.vue';
import ShowcaseCheckout from './ShowcaseCheckout.vue';
import ShowcaseInventory from './ShowcaseInventory.vue';
import {DEFAULT_INVENTORY, DEFAULT_PRODUCTS, type InventoryRow, type ProductSpec} from './showcaseData';

const PRODUCT_IMAGE_KEYS = ['watch', 'headphones', 'backpack'];
const DEFAULT_IMAGES: Record<string, string> = {
  watch: '/template-assets/Neutral-Watch.png',
  headphones: '/template-assets/Neutral-Headphones.png',
  backpack: '/template-assets/Neutral-Backpack.png',
  wallet: '/template-assets/Neutral-Wallet.png',
  tumbler: '/template-assets/Neutral-Tumbler.png',
  throw_: '/template-assets/Neutral-Blanket.png',
};

const props = defineProps<{
  images?: Record<string, string>;
  products?: ProductSpec[];
  inventory?: InventoryRow[];
}>();
const images = computed(() => ({...DEFAULT_IMAGES, ...props.images}));
const products = computed(() => props.products ?? DEFAULT_PRODUCTS);
const inventory = computed(() => props.inventory ?? DEFAULT_INVENTORY);
const signIn = ref(false);
const email = ref('');
const password = ref('');
const quantities = ref<(number | null)[]>([1, 1, 1]);
const added = ref<boolean[]>([false, false, false]);
const isMobile = ref(false);
if (typeof window !== 'undefined') {
  const query = window.matchMedia('(max-width: 720px)');
  const sync = () => { isMobile.value = query.matches; };
  sync();
  query.addEventListener('change', sync);
}
function setQuantity(index: number, value: number | null) {
  quantities.value[index] = value;
  added.value[index] = false;
}
function openSignIn(open: boolean) {
  signIn.value = open;
  if (open) { email.value = ''; password.value = ''; }
}
</script>

<template>
  <VStack :gap="0" data-theme-preview="true" class="theme-showcase-store">
    <TopNav label="Theme preview navigation">
      <template #heading><TopNavHeading heading="Studio" /></template>
      <template v-if="!isMobile" #centerContent>
        <TopNavItem label="Shop" href="#" is-selected @click.prevent />
        <TopNavItem label="New In" href="#" @click.prevent />
        <TopNavItem label="Stories" href="#" @click.prevent />
        <TopNavItem label="Help" href="#" @click.prevent />
      </template>
      <template #endContent>
        <HStack :gap="2" v-align="center">
          <HStack :gap="0.5">
            <Button label="Search" tooltip="Search" variant="ghost" is-icon-only href="#" @click.prevent><template #icon><Icon icon="search" size="md" /></template></Button>
            <Button label="Account" tooltip="Account" variant="ghost" is-icon-only href="#" @click.prevent>
              <template #icon><Icon :icon="shellIcon('UserIcon')" size="md" /></template>
            </Button>
            <Button label="Cart" tooltip="Cart" variant="ghost" is-icon-only href="#" @click.prevent>
              <template #icon><Icon :icon="shellIcon('ShoppingBagIcon')" size="md" /></template>
            </Button>
          </HStack>
          <Button label="Sign in" variant="primary" @click="openSignIn(true)" />
        </HStack>
      </template>
    </TopNav>

    <Section :padding="6" variant="transparent">
      <div class="theme-showcase-store__hero">
        <VStack :gap="4" h-align="center" class="theme-showcase-store__intro">
          <Heading :level="1" :accessibility-level="2" type="display-2" color="accent" justify="center">
            <Text type="inherit" display="block">Little joys,</Text>
            <Text type="inherit" display="block">everywhere you go</Text>
          </Heading>
          <Text type="body" color="secondary" justify="center">We believe the smallest details are the ones that matter most. Turn an ordinary day into something worth remembering.</Text>
        </VStack>
        <Grid :columns="{minWidth: 200, max: 3}" :gap="4" class="theme-showcase-store__products">
          <Card v-for="(product, index) in products" :key="product.name" :padding="0" height="100%">
            <VStack :gap="0" height="100%">
              <AspectRatio :ratio="1" fit="cover"><img :src="images[PRODUCT_IMAGE_KEYS[index]]" :alt="product.name" /></AspectRatio>
              <VStack :padding="4" :gap="2" h-align="center" height="100%" class="theme-showcase-store__product-copy">
                <Badge :label="product.badge" :variant="product.badgeVariant" />
                <Heading :level="2" justify="center">{{ product.name }}</Heading>
                <Text type="supporting" color="secondary" justify="center" display="block" class="theme-showcase-store__product-description">{{ product.description }}</Text>
                <HStack :gap="2" v-align="center" h-align="center" wrap="wrap" width="100%">
                  <NumberInput label="Quantity" is-label-hidden :value="quantities[index]" :min="1" :max="99" size="sm" :width="72"
                    @update:value="setQuantity(index, $event)" />
                  <Button :label="added[index] ? 'Added to cart' : 'Add to cart'" variant="secondary" size="sm" @click="added[index] = true" />
                </HStack>
              </VStack>
            </VStack>
          </Card>
        </Grid>
      </div>
    </Section>

    <Section :padding="6" variant="transparent" class="theme-showcase-store__cards-section">
      <VStack :gap="8">
        <div class="theme-showcase-store__split">
          <div class="theme-showcase-store__checkout"><ShowcaseCheckout /></div>
          <div class="theme-showcase-store__chat"><ShowcaseChat /></div>
        </div>
        <ShowcaseInventory :key="inventory.map(row => row.name).join('|')" :images="images" :inventory="inventory" />
      </VStack>
    </Section>

    <Dialog title="Sign in" purpose="form" :width="400" :is-open="signIn" :on-open-change="openSignIn">
      <form @submit.prevent="openSignIn(false)">
        <VStack :gap="4">
          <TextInput v-model:value="email" label="Email" placeholder="you@studio.com" />
          <TextInput v-model:value="password" label="Password" type="password" />
          <HStack :gap="2" h-align="end">
            <Button label="Cancel" variant="secondary" @click="openSignIn(false)" />
            <Button label="Sign in" variant="primary" type="submit" />
          </HStack>
        </VStack>
      </form>
    </Dialog>
  </VStack>
</template>

<style scoped>
.theme-showcase-store { background: var(--color-background-body); color: var(--color-text-primary); }
.theme-showcase-store__hero { width: min(100%, 880px); margin-inline: auto; display: flex; flex-direction: column; gap: var(--spacing-10); }
.theme-showcase-store__intro { width: min(100%, 560px); margin-inline: auto; }
.theme-showcase-store__products { width: 100%; }
.theme-showcase-store__product-copy { flex: 1 1 auto; }
.theme-showcase-store__products :deep(.astryx-card) { overflow: hidden; }
.theme-showcase-store__product-description { flex: 1 1 auto; }
.theme-showcase-store__split { display: flex; gap: var(--spacing-4); align-items: stretch; }
.theme-showcase-store__checkout { flex: 1 1 300px; min-width: 0; }
.theme-showcase-store__chat { flex: 2 1 520px; min-width: 0; }
@media (max-width: 950px) {
  .theme-showcase-store__split { flex-wrap: wrap; }
  .theme-showcase-store__checkout,
  .theme-showcase-store__chat { flex-basis: 100%; }
}
</style>
