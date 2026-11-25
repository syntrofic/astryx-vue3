<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox v0.7.17 (MIT).
import {TopNav, TopNavHeading, TopNavItem} from '@syntrofic/core/TopNav';
import {useSandboxSceneLink} from './sandboxSceneLinks';

defineProps<{current: 'home' | 'discover'}>();
const link = useSandboxSceneLink();
const pages = [
  {id: 'home', label: 'Home', path: '/pages/doc-home'},
  {id: 'docs', label: 'Documentation', path: '/pages/doc-docs'},
  {id: 'discover', label: 'Discover', path: '/pages/doc-discover'},
] as const;
</script>

<template>
  <TopNav label="Documentation navigation">
    <template #heading><TopNavHeading heading="Astryx" :heading-href="link('/pages/doc-home')" /></template>
    <template #centerContent>
      <TopNavItem v-for="page in pages" :key="page.id" :label="page.label" :href="link(page.path)" :is-selected="current === page.id" />
    </template>
  </TopNav>
</template>
