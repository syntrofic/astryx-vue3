<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {TopNavItem, TopNavMenu, TopNavMegaMenu, TopNavMegaMenuItem, TopNavMegaMenuFeaturedCard} from '@syntrofic/core/TopNav';
import type {ShellConfig} from './shellLabConfig';

defineProps<{mode: ShellConfig['topNavStyle']; selfHref: string}>();
const items = [
  {title: 'Analytics', description: 'View metrics and dashboards', onClick: () => {}},
  {title: 'Reports', description: 'Generate and export reports', onClick: () => {}},
  {title: 'Pipelines', description: 'Data processing workflows', onClick: () => {}},
];
</script>

<template>
  <TopNavItem label="Home" is-selected :on-click="() => {}" />
  <TopNavMegaMenu v-if="mode === 'mega'" label="Products">
    <template #items>
      <TopNavMegaMenuItem v-for="item in items" :key="item.title" v-bind="item" />
      <TopNavMegaMenuItem title="Integrations" description="Connect your tools" :on-click="() => {}" />
    </template>
    <template #featured>
      <TopNavMegaMenuFeaturedCard title="New: AI Features"
        description="Explore our latest AI-powered analytics tools for faster insights." link-label="Learn more"
        :link-href="selfHref" />
    </template>
  </TopNavMegaMenu>
  <TopNavMenu v-else-if="mode === 'menus'" label="Products" :items="items" />
  <TopNavItem v-else label="Products" :on-click="() => {}" />
  <TopNavItem label="Team" :on-click="() => {}" />
  <TopNavItem v-if="mode === 'items'" label="Reports" :on-click="() => {}" />
</template>
