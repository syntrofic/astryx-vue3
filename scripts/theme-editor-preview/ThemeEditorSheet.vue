<script setup lang="ts">
// Layout and fixture order from the Astryx 0.7.17 Theme Editor catalog.
import {computed, ref, shallowRef, watch, watchEffect} from 'vue';
import {LayerProvider, SegmentedControl, SegmentedControlItem, Theme, ToastViewport,
  type DefinedTheme, type ThemeMode} from '@syntrofic/core';
import {ThemeSheetFixture, type SheetFixture} from './sheetFixture';
import catalog from './sheet.generated.json';

const props = defineProps<{theme: DefinedTheme; initialMode: ThemeMode; colorModes?: readonly string[]; section?: string; hideHeader?: boolean}>();
const mode = ref<ThemeMode>(props.initialMode);
watch(() => props.initialMode, next => {mode.value = next;});
const onlyMode = computed(() => {
  const value = props.colorModes?.length === 1 ? props.colorModes[0] : undefined;
  return value === 'light' || value === 'dark' ? value : undefined;
});
const activeMode = computed(() => onlyMode.value ?? mode.value);
const activeItem = shallowRef<SheetFixture>();
watchEffect(() => {
  if (props.hideHeader) return;
  document.documentElement.style.colorScheme = activeMode.value === 'system' ? 'light dark' : activeMode.value;
});

function changeMode(next: string | null | undefined) {
  if (next === 'light' || next === 'dark' || next === 'system') mode.value = next;
}

const titles: Record<string, string> = {data: 'Data display', overlays: 'Overlays'};
const groups = computed(() => {
  const sections = props.section === 'overlays' ? [{id: 'overlays', items: catalog.overlaySection}]
    : catalog.groups.filter(group => !props.section || group.id === props.section);
  return (sections as ReadonlyArray<{id: string; items: readonly SheetFixture[]}>).map(group => {
    const cells = new Map<string, SheetFixture[]>();
    for (const item of group.items) {
      const variants = cells.get(item.name) ?? [];
      variants.push(item);
      cells.set(item.name, variants);
    }
    return {id: group.id, title: titles[group.id] ?? group.id, cells};
  });
});

function activate(item: SheetFixture, open: boolean) {
  if (open) activeItem.value = item;
  else if (activeItem.value === item) activeItem.value = undefined;
}
</script>

<template>
  <Theme :theme="theme" :mode="activeMode">
    <LayerProvider>
      <ToastViewport>
        <main class="theme-sheet">
          <header v-if="!hideHeader" class="theme-sheet__header">
            <h1>{{ theme.name }}: {{ section ? groups[0]?.title : 'every component' }}</h1>
            <SegmentedControl v-if="!onlyMode" label="Color mode" size="sm" :value="mode" @change="changeMode">
              <SegmentedControlItem value="system" label="System" />
              <SegmentedControlItem value="light" label="Light" />
              <SegmentedControlItem value="dark" label="Dark" />
            </SegmentedControl>
          </header>
          <section v-for="group in groups" :key="group.id" class="theme-sheet__section">
            <h2>{{ group.title }}</h2>
            <div class="theme-sheet__grid" :class="{'theme-sheet__grid--pages': group.id === 'pages'}">
              <article v-for="[name, variants] in group.cells" :key="name" class="theme-sheet__cell">
                <h3>{{ name }}</h3>
                <div class="theme-sheet__row">
                  <div v-for="(item, index) in variants" :key="index" class="theme-sheet__item">
                    <p v-if="item.label">{{ item.label }}</p>
                    <ThemeSheetFixture :item="item" :active="activeItem === item" @activate="activate(item, $event)" />
                  </div>
                </div>
              </article>
            </div>
          </section>
        </main>
      </ToastViewport>
    </LayerProvider>
  </Theme>
</template>

<style scoped>
.theme-sheet {
  background: var(--color-background-body);
  color: var(--color-text-primary);
  min-block-size: 100dvh;
  font-family: var(--font-family-body);
}
.theme-sheet__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  border-block-end: 1px solid var(--color-border);
  padding: 12px 14px;
}
.theme-sheet h1, .theme-sheet h2, .theme-sheet h3, .theme-sheet__item > p {
  font-family: ui-monospace, monospace;
  margin: 0;
}
.theme-sheet h1 {font-size: 16px; text-transform: none;}
.theme-sheet h2 {font-size: 14px; margin: 16px 14px 0; text-transform: capitalize;}
.theme-sheet h3 {font-size: 12px; margin-block-end: 8px;}
.theme-sheet__item > p {font-size: 10px; color: var(--color-text-secondary);}
.theme-sheet__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
  align-items: start;
  gap: 14px;
  padding: 14px;
}
.theme-sheet__grid--pages {grid-template-columns: minmax(0, 1fr);}
.theme-sheet__cell {min-inline-size: 0; border: 1px dashed var(--color-border-emphasized); padding: 10px;}
.theme-sheet__row {display: flex; flex-wrap: wrap; align-items: flex-start; gap: 10px;}
.theme-sheet__item {min-inline-size: 0; max-inline-size: 100%;}
.theme-sheet__grid--pages .theme-sheet__item {inline-size: 100%;}
</style>
