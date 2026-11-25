<script setup lang="ts">
import {computed, defineAsyncComponent, h, onMounted, ref, shallowRef, type Component} from 'vue';
import {
  AppShell, LayerProvider, SegmentedControl, SegmentedControlItem, SideNav,
  SideNavItem, Text, Theme, ToastViewport, TopNav, TopNavHeading, VStack,
  type DefinedTheme, type ThemeMode,
} from '@syntrofic/core';
import {getPortedTemplate} from '../../data/portedTemplates';
import {astryxTheme} from '../../theme';
import type {ThemePreviewColors} from './themePreviewColors';

interface PreviewRegistration {
  version: 1;
  theme: string | null;
  pages: readonly string[];
}
interface RegistryModule {
  themes: Readonly<Record<string, DefinedTheme>>;
  themeModes?: Readonly<Partial<Record<string, 'light' | 'dark'>>>;
}
interface PreviewPage {
  id: string;
  label: string;
  view?: Component;
}

const props = defineProps<{docSlug: string; siteMode: 'light' | 'dark'}>();
const Overview = defineAsyncComponent(() => import('./ThemeEditorOverview.vue'));
const Components = defineAsyncComponent(() => import('../../../../../../scripts/theme-editor-preview/ThemeEditorSheet.vue'));
const Colors = defineAsyncComponent(() => import('./ThemeEditorColors.vue'));
const files = import.meta.glob<PreviewRegistration>('../../../theme-preview.json', {eager: true, import: 'default'});
const registration: PreviewRegistration | undefined = Object.values(files)[0];
const modules = import.meta.glob<RegistryModule>([
  '../../../syntrofic-themes.ts', '../../../syntrofic-themes.js',
  '../../../../syntrofic-themes.ts', '../../../../syntrofic-themes.js',
]);
const colorFiles = import.meta.glob<ThemePreviewColors>('../../../themes/*/*.colors.json', {import: 'default'});
const selectedTheme = shallowRef<DefinedTheme>();
const selectedColors = shallowRef<ThemePreviewColors>();
const fixedMode = ref<'light' | 'dark'>();
const mode = ref<ThemeMode>('system');
const waiting = ref(Boolean(registration?.theme));
onMounted(async () => {
  const slug = registration?.theme;
  if (!slug) return;
  for (const load of Object.values(modules)) {
    try {
      const registry = await load();
      if (!Object.hasOwn(registry.themes, slug)) continue;
      selectedTheme.value = registry.themes[slug];
      fixedMode.value = registry.themeModes?.[slug];
      break;
    } catch {
      // If a registered theme disappeared, keep the app's own theme.
    }
  }
  const loadColors = colorFiles[`../../../themes/${slug}/${slug}.colors.json`];
  try {
    if (selectedTheme.value && loadColors) selectedColors.value = await loadColors();
  } finally {
    waiting.value = false;
  }
});

const theme = computed(() => selectedTheme.value ?? astryxTheme);
const navHeading = computed(() => h(TopNavHeading, {heading: selectedTheme.value?.name ?? 'app theme'}));
const effectiveMode = computed<ThemeMode>(() => selectedTheme.value ? fixedMode.value ?? mode.value : props.siteMode);
const defaults: Readonly<Record<string, string>> = {overview: 'Overview', components: 'Components', colors: 'Colors'};
const pages = computed(() => (registration?.pages ?? []).flatMap<PreviewPage>(id => {
  if (id === 'colors' && !selectedTheme.value) return [];
  if (Object.hasOwn(defaults, id)) return [{id, label: defaults[id]}];
  const template = id.startsWith('template-') ? getPortedTemplate(id.slice('template-'.length)) : undefined;
  return template ? [{id, label: template.label, view: template.component}] : [];
}));
const page = computed(() => pages.value.find(item => item.id === props.docSlug) ?? pages.value[0]);
const hasColors = computed(() => Boolean(selectedColors.value && pages.value.some(item => item.id === 'colors')));

function changeMode(value: string | null | undefined) {
  if (value === 'light' || value === 'dark' || value === 'system') mode.value = value;
}
</script>

<template>
  <Theme :theme="theme" :mode="effectiveMode">
    <LayerProvider>
      <ToastViewport>
        <AppShell height="fill" :content-padding="0">
          <template #topNav>
            <TopNav label="Theme preview" :heading="navHeading">
              <template v-if="selectedTheme && !fixedMode" #endContent>
                <SegmentedControl size="sm" label="Color mode" :value="mode" @change="changeMode">
                  <SegmentedControlItem value="light" label="Light" />
                  <SegmentedControlItem value="dark" label="Dark" />
                  <SegmentedControlItem value="system" label="System" />
                </SegmentedControl>
              </template>
            </TopNav>
          </template>
          <template v-if="pages.length" #sideNav>
            <SideNav label="Theme preview pages">
              <SideNavItem v-for="item in pages" :key="item.id" :label="item.label"
                :href="'#/theme-preview/' + item.id" :is-selected="page?.id === item.id" />
            </SideNav>
          </template>
          <VStack v-if="waiting || !page" :padding="4">
            <Text role="status">{{ waiting ? 'Loading theme preview…' : 'No theme preview pages are registered.' }}</Text>
          </VStack>
          <Overview v-else-if="page.id === 'overview'" :theme-name="selectedTheme?.name" :has-colors="hasColors" />
          <Components v-else-if="page.id === 'components'" :theme="theme" :initial-mode="effectiveMode" hide-header />
          <Colors v-else-if="page.id === 'colors'" :slug="theme.name" :colors="selectedColors" />
          <component :is="page.view" v-else-if="page.view" />
        </AppShell>
      </ToastViewport>
    </LayerProvider>
  </Theme>
</template>

