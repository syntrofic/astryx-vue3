<script setup lang="ts">
import {computed, reactive, ref, watch} from 'vue';
import {AppShell} from '@syntrofic/core/AppShell';
import {AspectRatio} from '@syntrofic/core/AspectRatio';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Dialog} from '@syntrofic/core/Dialog';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {Theme, useTheme, useThemeName, type DefinedTheme, type ThemeMode} from '@syntrofic/core/theme';
import {useToast} from '@syntrofic/core/Toast';
import {TopNav, TopNavHeading, TopNavItem} from '@syntrofic/core/TopNav';
import {SITE_THEMES} from '../../website/data/themes';
import {shellIcon} from '../shared/shellIcons';
import {DEFAULT_PRODUCTS} from './data';
import ShowcaseChat from './ShowcaseChat.vue';
import ShowcaseCheckout from './ShowcaseCheckout.vue';
import ShowcaseInventory from './ShowcaseInventory.vue';

const parentName = useThemeName();
const parentTheme = useTheme();
const inheritedTheme = computed(() => SITE_THEMES.find(item => item.name === parentName.value));
const themeName = ref(inheritedTheme.value?.name ?? 'neutral');
const preferredMode = ref<ThemeMode>(parentTheme.mode);
watch(inheritedTheme, entry => {
  if (entry) themeName.value = entry.name;
});
watch(() => parentTheme.mode, mode => { preferredMode.value = mode; });
const themeOptions = SITE_THEMES.map(theme => ({value: theme.name, label: theme.displayName}));
const theme = computed(() => SITE_THEMES.find(item => item.name === themeName.value) ?? SITE_THEMES[0]!);
const selectedTheme = computed<DefinedTheme>(() => ({name: theme.value.name, __built: true, tokens: {}}));
const mode = computed<ThemeMode>(() => theme.value.colorModes.includes(preferredMode.value) ? preferredMode.value : theme.value.colorModes[0] === 'dark' ? 'dark' : 'light');
const modes = computed(() => theme.value.colorModes.map(value => ({value, label: value === 'dark' ? 'Dark' : 'Light'})));
const products = reactive(DEFAULT_PRODUCTS.map((product, index) => ({
  ...product, image: `/website/themes/Neutral-${['Watch', 'Headphones', 'Backpack'][index]}.jpg`, quantity: 1 as number | null, added: false,
})));
const signIn = ref(false);
const email = ref('');
const password = ref('');
const toast = useToast();

function setSignIn(open: boolean) {
  signIn.value = open;
  email.value = '';
  password.value = '';
}
function demo(body: string, id: string) {
  toast({body: `Demo: ${body}`, uniqueID: id});
}
</script>

<template>
  <Theme :theme="selectedTheme" :mode="mode">
    <AppShell height="auto" variant="surface" :content-padding="0" data-theme-preview="true">
      <template #topNav>
        <TopNav label="Theme preview navigation">
          <template #heading><TopNavHeading heading="Studio" /></template>
          <template #centerContent>
            <TopNavItem v-for="item in ['Shop', 'New In', 'Stories', 'Help']" :key="item" :label="item" :is-selected="item === 'Shop'"
              @click="demo(`${item} would open here`, item)" />
          </template>
          <template #endContent>
            <Button label="Search" icon="search" is-icon-only variant="ghost" @click="demo('store search would open here', 'search')" />
            <Button label="Account" :icon="shellIcon('ProfileIcon')" is-icon-only variant="ghost" @click="setSignIn(true)" />
            <Button label="Cart" :icon="shellIcon('ShoppingBagIcon')" is-icon-only variant="ghost" @click="demo('the cart would open here', 'cart')" />
            <Button label="Sign in" variant="primary" @click="setSignIn(true)" />
          </template>
        </TopNav>
      </template>
      <main class="theme-showcase">
        <HStack :gap="2" h-align="end" wrap="wrap">
          <Selector label="Theme" is-label-hidden :value="themeName" :options="themeOptions" @update:value="themeName = $event ?? 'neutral'" />
          <Selector label="Color mode" is-label-hidden :value="mode" :options="modes" @update:value="preferredMode = $event === 'dark' ? 'dark' : 'light'" />
        </HStack>
        <VStack :gap="6" h-align="center" class="theme-showcase__store">
          <VStack :gap="4" h-align="center" class="theme-showcase__intro">
            <Heading :level="1" type="display-2" color="accent" justify="center">Little joys,<br />everywhere you go</Heading>
            <Text type="body" color="secondary" justify="center">We believe the smallest details are the ones that matter most. Turn an ordinary day into something worth remembering.</Text>
          </VStack>
          <div class="theme-showcase__products">
            <Card v-for="product in products" :key="product.name" :padding="0" height="100%">
              <VStack :gap="0" height="100%">
                <AspectRatio :ratio="1" fit="cover"><img :src="product.image" :alt="product.name" loading="lazy" /></AspectRatio>
                <VStack :padding="4" :gap="2" h-align="center">
                  <Badge :label="product.badge" :variant="product.badgeVariant" />
                  <Heading :level="2" justify="center">{{ product.name }}</Heading>
                  <Text type="supporting" color="secondary" justify="center">{{ product.description }}</Text>
                  <HStack :gap="2" h-align="center" v-align="center" wrap="wrap">
                    <NumberInput label="Quantity" is-label-hidden :value="product.quantity" :min="1" :max="99" size="sm" :width="72"
                      @update:value="product.quantity = $event; product.added = false" />
                    <Button :label="product.added ? 'Added to cart' : 'Add to cart'" :is-disabled="!product.quantity"
                      variant="secondary" size="sm" @click="product.added = true" />
                  </HStack>
                </VStack>
              </VStack>
            </Card>
          </div>
        </VStack>
        <div class="theme-showcase__cards">
          <ShowcaseCheckout />
          <ShowcaseChat />
        </div>
        <ShowcaseInventory />
      </main>
    </AppShell>
    <Dialog title="Sign in" purpose="form" :width="400" :is-open="signIn" :on-open-change="setSignIn">
      <form @submit.prevent="setSignIn(false)">
        <VStack :gap="4">
          <TextInput v-model:value="email" label="Email" placeholder="you@studio.com" />
          <TextInput v-model:value="password" label="Password" type="password" />
          <HStack :gap="2" h-align="end">
            <Button label="Cancel" variant="secondary" @click="setSignIn(false)" />
            <Button label="Sign in" variant="primary" type="submit" />
          </HStack>
        </VStack>
      </form>
    </Dialog>
  </Theme>
</template>

<style scoped>
.theme-showcase {
  display: grid;
  gap: var(--spacing-8);
  padding: var(--spacing-6);
}
.theme-showcase__store { inline-size: min(100%, 880px); margin-inline: auto; }
.theme-showcase__intro { inline-size: min(100%, 560px); }
.theme-showcase__products,
.theme-showcase__cards {
  display: grid;
  inline-size: 100%;
  gap: var(--spacing-4);
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
}
.theme-showcase__cards { grid-template-columns: repeat(auto-fit, minmax(min(100%, 360px), 1fr)); }
</style>
