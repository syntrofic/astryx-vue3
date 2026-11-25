<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox v0.7.17 SandboxShell and SandboxNav (MIT).
import {computed, ref, watch} from 'vue';
import {AppShell, DropdownMenu, SideNav, SideNavHeading, SideNavItem, SideNavSection} from '@syntrofic/core';
import catalog from './catalog.generated.json';
import {previewPath, previewThemes, type PreviewMode, type PreviewThemeName} from './previewShellData';
import {controlIcon, headingIcon, navIcons} from './sandboxCatalogIcons';

const props = defineProps<{route: string; themeName: PreviewThemeName; mode: PreviewMode}>();
const emit = defineEmits<{themeChange: [name: PreviewThemeName]; modeChange: [mode: PreviewMode]}>();
const currentPath = computed(() => previewPath(props.route));
const inMotionLab = computed(() => currentPath.value === 'pages/motion-lab' || currentPath.value.startsWith('pages/motion-lab/'));
const isCollapsed = ref(inMotionLab.value);
watch(inMotionLab, active => { isCollapsed.value = active; });
const resizable = {defaultWidth: 300, minWidth: 220, maxWidth: 420, autoSaveId: 'sandbox-side-nav'};
const categoryIcons: Readonly<Partial<Record<string, typeof navIcons.box>>> = {
  'components-patterns': navIcons.box,
  themes: navIcons.palette,
  tools: navIcons.wrench,
};
const themeItems = previewThemes.map(({name, label}) => ({label, onClick: () => emit('themeChange', name)}));
const modeItems = [
  {label: 'Light', onClick: () => emit('modeChange', 'light')},
  {label: 'Dark', onClick: () => emit('modeChange', 'dark')},
];
</script>

<template>
  <AppShell :content-padding="0">
    <template #sideNav>
      <SideNav :collapsible="{isCollapsed, onCollapsedChange: value => isCollapsed = value}" :resizable="resizable">
        <template #header>
          <SideNavHeading heading="Sandbox" :icon="headingIcon()">
            <template #headerEndContent>
              <div class="sandbox-catalog-shell__controls" :data-sandbox-theme="themeName">
                <DropdownMenu
                  :button="{label: 'Theme', icon: controlIcon('palette'), variant: 'ghost', size: 'sm', isIconOnly: true}"
                  :menu-width="160" :items="themeItems" />
                <DropdownMenu
                  :button="{label: mode === 'dark' ? 'Dark mode' : 'Light mode', icon: controlIcon(mode === 'dark' ? 'moon' : 'sun'), variant: 'ghost', size: 'sm', isIconOnly: true}"
                  :menu-width="160" :items="modeItems" />
              </div>
            </template>
          </SideNavHeading>
        </template>
        <SideNavSection title="Sandbox">
          <SideNavItem label="Home" href="#/sandbox" :is-selected="currentPath === ''" :icon="navIcons.home" />
          <SideNavItem v-for="category in catalog" :key="category.slug" :label="category.label"
            :href="'#/sandbox/' + category.slug"
            :is-selected="currentPath === category.slug" :icon="categoryIcons[category.slug]" />
        </SideNavSection>
        <SideNavSection title="Audits">
          <SideNavItem label="Template Audits" href="#/sandbox/templates" :is-selected="currentPath === 'templates'" :icon="navIcons.appWindow" />
          <SideNavItem label="Component Audits" href="#/sandbox/pages/component-scores"
            :is-selected="currentPath.startsWith('pages/component-scores')" icon="checkDouble" />
        </SideNavSection>
      </SideNav>
    </template>
    <slot />
  </AppShell>
</template>

<style scoped>
.sandbox-catalog-shell__controls { display: flex; gap: 2px; }
</style>
