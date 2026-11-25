<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, h} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {NavIcon} from '@syntrofic/core/NavIcon';
import {
  TopNav, TopNavHeading, TopNavItem, TopNavMenu, TopNavMegaMenu, TopNavMegaMenuItem, TopNavMegaMenuFeaturedCard,
} from '@syntrofic/core/TopNav';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {shellIcon} from '../../../templates/shared/shellIcons';

const props = defineProps<{variant?: 'topnav-menu' | 'mega-menu'}>();
const mega = computed(() => props.variant === 'mega-menu');
const href = computed(() => `#/sandbox/pages/${props.variant ?? 'topnav-menu'}`);
const menuItems = {
  Products: [
    ['Approach', 'Microbiome science for human health', 'approach'],
    ['Platform', 'End-to-end discovery and development', 'platform'],
  ],
  Science: [
    ['Research', 'Published studies and clinical trials', 'research'],
    ['Publications', 'Peer-reviewed papers and white papers', 'publications'],
    ['Team', 'Meet our scientific advisory board', 'team'],
  ],
  More: [
    ['Settings', 'Configure your preferences', 'settings'],
    ['Help', 'Documentation and support', 'help'],
  ],
};
const megaItems = {
  Products: [
    ['Analytics', 'Track and analyze user behavior across your applications', 'analytics', 'SignalIcon'],
    ['Platform', 'End-to-end infrastructure for building at scale', 'platform', 'PackageIcon'],
    ['Security', 'Enterprise-grade protection for your data and users', 'security', 'ShieldIcon'],
    ['Automation', 'Streamline workflows with intelligent automation tools', 'automation', 'BoltIcon'],
    ['Developer Tools', 'APIs, SDKs, and CLI tools for integration', 'dev-tools', 'CodeIcon'],
    ['Global Network', 'Low-latency edge infrastructure in 40+ regions', 'network', 'GlobeIcon'],
  ],
  Solutions: [
    ['Enterprise', 'Solutions for large-scale organizations', 'enterprise', 'PackageIcon'],
    ['Startups', 'Get started fast with startup-friendly pricing', 'startups', 'BoltIcon'],
    ['Developers', 'Build with powerful APIs and documentation', 'developers', 'CodeIcon'],
  ],
  Features: [
    ['Dashboard', 'Overview of your key metrics', 'dashboard', 'SignalIcon'],
    ['Integrations', 'Connect with your favorite tools', 'integrations', 'CodeIcon'],
    ['API Access', 'Programmatic access to all features', 'api', 'GlobeIcon'],
  ],
};
const meta = computed(() => [
  {label: 'Marketing', menus: mega.value ? ['Products', 'Solutions'] as const : ['Products', 'Science'] as const},
  {label: 'App', menus: mega.value ? ['Features'] as const : ['More'] as const},
]);
const logoDots = [[12, 12, 3], [12, 5, 1.5], [18.5, 8.5, 1.5], [18.5, 15.5, 1.5],
  [12, 19, 1.5], [5.5, 15.5, 1.5], [5.5, 8.5, 1.5]];
const placeholderIcon = () => h('svg', {
  width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5,
  'aria-hidden': 'true',
}, [h('rect', {x: 3, y: 3, width: 18, height: 18, rx: 4})]);
function standardItems(name: string) {
  return (menuItems[name as keyof typeof menuItems] ?? []).map(([title, description, target]) => ({
    title, description, href: `${href.value}#${target}`,
    ...(name !== 'More' ? {icon: placeholderIcon()} : {}),
  }));
}
function largeItems(name: string) {
  return (megaItems[name as keyof typeof megaItems] ?? []).map(([title, description, target, icon]) => ({
    title, description, href: `${href.value}#${target}`, icon: h(Icon, {icon: shellIcon(icon ?? 'PackageIcon'), size: 'md'}),
  }));
}
</script>

<template>
  <VStack :gap="6" max-width="960px">
    <VStack :gap="2">
      <Heading :level="1">{{ mega ? 'Mega Menu' : 'TopNav Menu' }}</Heading>
      <Text color="secondary">{{ mega
        ? 'A top nav variation with a full-width mega menu that appears on hover. Uses the slots API with TopNavMegaMenuItem components.'
        : 'A nav item with a hover-triggered overflow menu. Hover over “Products” or “Science” to see the popover.' }}</Text>
    </VStack>
    <VStack v-for="nav in meta" :key="nav.label" :gap="3">
      <Heading :level="2">{{ mega
        ? (nav.label === 'Marketing' ? 'With Featured Content' : 'Without Featured Content')
        : (nav.label === 'Marketing' ? 'Marketing Nav' : 'Simple Nav') }}</Heading>
      <TopNav :label="nav.label === 'Marketing' ? 'Marketing navigation' : 'Simple navigation'" class="navigation-menu">
        <template #heading>
          <TopNavHeading :heading="nav.label" :heading-href="href">
            <template v-if="nav.label === 'Marketing'" #logo>
              <NavIcon>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  stroke-width="2" aria-hidden="true">
                  <circle v-for="[cx, cy, r] in logoDots" :key="`${cx}-${cy}`" :cx="cx" :cy="cy" :r="r" />
                </svg>
              </NavIcon>
            </template>
          </TopNavHeading>
        </template>
        <template #startContent>
          <TopNavItem v-if="nav.label === 'App'" label="Home" :href="href" is-selected />
          <template v-for="menu in nav.menus" :key="menu">
            <TopNavMenu v-if="!mega" :label="menu" :items="standardItems(menu)" />
            <TopNavMegaMenu v-else :label="menu">
              <template #items>
                <div class="navigation-menu__items">
                  <TopNavMegaMenuItem v-for="item in largeItems(menu)" :key="item.title" v-bind="item" />
                </div>
              </template>
              <template v-if="menu !== 'Features'" #featured>
                <TopNavMegaMenuFeaturedCard v-if="menu === 'Products'" title="What's new in v4.0"
                  description="Explore the latest features including AI-powered analytics and real-time collaboration."
                  image="https://images.unsplash.com/photo-1551434678-e076c223a692?w=560&h=280&fit=crop"
                  image-alt="Team collaboration" link-label="Read the announcement" :link-href="`${href}#announcement`" />
                <TopNavMegaMenuFeaturedCard v-else title="Customer Stories"
                  description="See how leading companies are building with our platform."
                  link-label="View case studies" :link-href="`${href}#case-studies`" />
              </template>
            </TopNavMegaMenu>
          </template>
          <TopNavItem v-if="nav.label === 'Marketing'" label="Learn" :href="href" />
          <TopNavItem v-else-if="mega" label="Pricing" :href="href" />
        </template>
        <template v-if="nav.label === 'Marketing' || mega" #endContent>
          <Button v-if="nav.label === 'Marketing'" label="Login" variant="ghost" />
          <Button :label="nav.label === 'Marketing' ? 'Get started' : 'Sign in'" variant="primary" />
        </template>
      </TopNav>
    </VStack>
  </VStack>
</template>

<style scoped>
.navigation-menu { border: 1px solid var(--color-border); border-radius: var(--radius-container); }
.navigation-menu__items { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(180px, 100%), 1fr)); gap: var(--spacing-2); }
</style>
