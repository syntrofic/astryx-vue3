<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {AppShell} from '@syntrofic/core/AppShell';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Grid} from '@syntrofic/core/Grid';
import {Icon} from '@syntrofic/core/Icon';
import {NavIcon} from '@syntrofic/core/NavIcon';
import {VStack} from '@syntrofic/core/Stack';
import {
  TopNav, TopNavHeading, TopNavItem, TopNavMegaMenu,
  TopNavMegaMenuFeaturedCard, TopNavMegaMenuItem,
} from '@syntrofic/core/TopNav';
import {useToast} from '@syntrofic/core/Toast';
import {useSiteSection} from '../../website/router';
import {BRAND_ITEMS, CATEGORY_TILES, SHOP_ITEMS} from '../shared/shellData';
import {shellIcon} from '../shared/shellIcons';

const path = '#/playground/shell-top-nav';
const menus = [
  {label: 'Shop', items: SHOP_ITEMS, feature: {
    title: 'The Autumn Edit',
    description: 'Layering staples in warm, earthy tones.',
    image: '/template-assets/texture-beige-horizontal-1.png',
    imageAlt: 'Autumn collection lookbook',
    linkLabel: 'Shop the edit',
    linkHref: `${path}#autumn-edit`,
  }},
  {label: 'Brands', items: BRAND_ITEMS, feature: {
    title: 'Meet Studio Mara',
    description: 'Modern tailoring, made to last.',
    image: '/template-assets/texture-beige-horizontal-2.png',
    imageAlt: 'Studio Mara lookbook',
    linkLabel: 'Discover the label',
    linkHref: `${path}#studio-mara`,
  }},
];
const sections = ['autumn-edit', 'studio-mara', 'more-categories'];
const columns = {minWidth: 160, repeat: 'fit'} as const;
const toast = useToast();
useSiteSection('playground');

function demo(body: string, id: string): void {
  toast({body: `Demo: ${body} would open here`, uniqueID: id});
}
</script>

<template>
  <AppShell variant="surface" :content-padding="6" class="shell-top-nav">
    <template #topNav>
      <TopNav label="Lumen storefront navigation">
        <template #heading>
          <TopNavHeading heading="Lumen" :heading-href="path">
            <template #logo><NavIcon><Icon :icon="shellIcon('ShoppingBagIcon')" size="sm" /></NavIcon></template>
          </TopNavHeading>
        </template>
        <template #centerContent>
          <TopNavMegaMenu v-for="menu in menus" :key="menu.label" :label="menu.label">
            <template #items>
              <Grid :columns="2" :gap="2" class="shell-top-nav__mega-items">
                <TopNavMegaMenuItem v-for="item in menu.items" :key="item.name" :title="item.name"
                  :description="item.tagline" :icon="h(Icon, {icon: shellIcon(item.icon), size: 'md', color: 'secondary'})"
                  @click="demo(item.name, item.name)" />
              </Grid>
            </template>
            <template #featured>
              <TopNavMegaMenuFeaturedCard v-bind="menu.feature" class="shell-top-nav__featured" />
            </template>
          </TopNavMegaMenu>
          <TopNavItem label="Sale" @click="demo('sale', 'sale')" />
          <TopNavItem label="Service" @click="demo('service', 'service')" />
        </template>
        <template #endContent>
          <Button label="Search products" tooltip="Search" variant="ghost" is-icon-only
            @click="demo('product search', 'search')">
            <template #icon><Icon :icon="shellIcon('SearchIcon')" size="sm" /></template>
          </Button>
          <Button label="Sign in" variant="ghost" @click="demo('sign-in', 'sign-in')" />
          <Button label="Checkout" variant="primary" @click="demo('checkout', 'checkout')">
            <template #icon><Icon :icon="shellIcon('CartIcon')" size="sm" /></template>
            <template #end-content><Badge :label="3" /></template>
          </Button>
        </template>
      </TopNav>
    </template>
    <VStack :gap="10" class="shell-top-nav__content">
      <Card variant="muted" :padding="0" width="100%" :height="360" />
      <VStack v-for="section in sections" :id="section" :key="section" :gap="4"
        class="s-site-section" tabindex="-1">
        <Card variant="muted" :padding="0" :width="200" :height="24" />
        <Grid :columns="columns" :gap="4">
          <VStack v-for="tile in CATEGORY_TILES" :key="tile" :gap="2">
            <Card variant="muted" :padding="0" width="100%" :height="120" />
            <Card variant="muted" :padding="0" width="60%" :height="14" />
          </VStack>
        </Grid>
      </VStack>
    </VStack>
  </AppShell>
</template>

<style scoped>
.shell-top-nav { block-size: 100%; }
.shell-top-nav__content { max-inline-size: 1100px; margin-inline: auto; }
.shell-top-nav__mega-items { grid-column: 1 / -1; inline-size: min(520px, 100%); }
.shell-top-nav__featured { inline-size: min(240px, 100%); }
</style>
