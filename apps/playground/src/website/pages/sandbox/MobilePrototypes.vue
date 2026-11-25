<script setup lang="ts">
// Adapted from Astryx Sandbox 0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, h, onMounted, onUnmounted, ref, watch, type Component} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {ClickableCard} from '@syntrofic/core/ClickableCard';
import {DropdownMenu} from '@syntrofic/core/DropdownMenu';
import {LayerProvider} from '@syntrofic/core/Layer';
import {SideNav, SideNavHeading, SideNavItem, SideNavSection} from '@syntrofic/core/SideNav';
import {Heading, Text} from '@syntrofic/core/Text';
import {Theme, type DefinedTheme} from '@syntrofic/core/theme';
import {SITE_THEMES} from '../../data/themes';
import {navigate} from '../../router';
import {PROTOTYPE_CATEGORIES, PROTOTYPES, type PrototypeCategory} from './mobilePrototypes/catalog';
import PrototypeFrame from './mobilePrototypes/PrototypeFrame.vue';
import {findPrototype} from './mobilePrototypes/registry';

const props = defineProps<{query?: string}>();
const path = '/sandbox/pages/mobile-prototypes';
const official = 'https://astryx.atmeta.com/sandbox/pages/mobile-prototypes/';
const choices = [
  {id: 'neutral', label: 'Neutral'}, {id: 'matcha', label: 'Matcha'}, {id: 'stone', label: 'Stone'},
  {id: 'gothic', label: 'Gothic'}, {id: 'chocolate', label: 'Chocolate'}, {id: 'y2k', label: 'Y2K'},
].filter(choice => SITE_THEMES.some(theme => theme.name === choice.id));
const initialSettings = new URLSearchParams(props.query);
const embedded = initialSettings.get('embed') === '1';
const requestedTheme = initialSettings.get('theme');
const themeName = ref(embedded ? choices.find(choice => choice.id === requestedTheme)?.id ?? 'neutral' : 'neutral');
const mode = ref<'light' | 'dark'>(embedded && initialSettings.get('mode') === 'dark' ? 'dark' : 'light');
const hasMounted = ref(false);
const theme = computed<DefinedTheme>(() => ({name: themeName.value, tokens: {}, __built: true}));
const themeLabel = computed(() => choices.find(choice => choice.id === themeName.value)?.label ?? 'Neutral');
const themeItems = choices.map(choice => ({label: choice.label, onClick: () => { themeName.value = choice.id; }}));
const categories = PROTOTYPE_CATEGORIES.map(category => ({category, entries: PROTOTYPES.filter(item => item.category === category)}));
const selectedIndex = computed(() => {
  const id = new URLSearchParams(props.query).get('p');
  return PROTOTYPES.findIndex(item => item.id === id);
});
const selected = computed(() => PROTOTYPES[selectedIndex.value]);
const implementation = computed(() => selected.value ? findPrototype(selected.value.id) : undefined);
const alternate = computed(() => implementation.value?.alternate && selected.value?.hasAlternative);
const analysis = computed(() => implementation.value?.analysis);

const homeIcon: Component = () => h('svg', {viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true'}, [
  h('path', {d: 'M3 9.5L12 3l9 6.5'}), h('path', {d: 'M5 10v10h5v-6h4v6h5V10'}),
]);

function categoryVariant(category: PrototypeCategory) {
  return category === 'Blocks migration' ? 'error' : 'info';
}
function select(id?: string): void {
  const query = new URLSearchParams(props.query);
  if (id) query.set('p', id);
  else query.delete('p');
  const next = query.toString();
  navigate(`${path}${next ? `?${next}` : ''}`, {replace: true});
}
function onKeyDown(event: KeyboardEvent): void {
  if (!selected.value || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
  const target = event.target;
  if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]')) return;
  const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
  const next = step ? PROTOTYPES[selectedIndex.value + step] : undefined;
  if (next) select(next.id);
}
function syncEmbeddedTheme(event: MessageEvent): void {
  if (event.origin !== window.location.origin || event.data?.type !== 'astryx-theme-sync') return;
  const {theme, mode: appearance} = event.data;
  if (typeof theme === 'string' && choices.some(choice => choice.id === theme)) themeName.value = theme;
  if (appearance === 'light' || appearance === 'dark') mode.value = appearance;
}
onMounted(() => {
  if (embedded) window.addEventListener('message', syncEmbeddedTheme);
  else {
    try {
      const storedTheme = window.localStorage.getItem('astryx-sandbox-theme');
      const storedMode = window.localStorage.getItem('astryx-sandbox-mode');
      if (storedTheme && choices.some(choice => choice.id === storedTheme)) themeName.value = storedTheme;
      if (storedMode === 'light' || storedMode === 'dark') mode.value = storedMode;
    } catch {
      // The gallery can still switch themes when storage is unavailable.
    }
  }
  hasMounted.value = true;
  window.addEventListener('keydown', onKeyDown);
});
onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown);
  if (embedded) window.removeEventListener('message', syncEmbeddedTheme);
});
watch([themeName, mode], ([name, appearance]) => {
  if (!hasMounted.value || embedded) return;
  try {
    window.localStorage.setItem('astryx-sandbox-theme', name);
    window.localStorage.setItem('astryx-sandbox-mode', appearance);
  } catch {
    // The choice stays active for this visit.
  }
});

const compactItems = [{label: 'Overview', onClick: () => select()}, ...PROTOTYPES.map(item => ({
  label: item.name, onClick: () => select(item.id),
}))];
</script>

<template>
  <Theme :theme="theme" :mode="mode">
    <LayerProvider>
      <div class="mobile-prototypes">
        <SideNav class="mobile-prototypes__nav">
          <template #header><SideNavHeading heading="Mobile Prototypes" /></template>
          <SideNavItem label="Overview" :icon="homeIcon" :is-selected="!selected" :on-click="() => select()" />
          <SideNavSection v-for="group in categories" :key="group.category" :title="group.category" is-header-hidden>
            <SideNavItem v-for="item in group.entries" :key="item.id" :label="item.name" :is-selected="selected?.id === item.id"
              :on-click="() => select(item.id)" />
          </SideNavSection>
          <template #footer>
            <div class="mobile-prototypes__theme-controls">
              <div><DropdownMenu :button="{label: themeLabel, variant: 'ghost', size: 'sm'}" :items="themeItems" has-chevron /></div>
              <Button variant="ghost" size="sm" is-icon-only :label="mode === 'light' ? 'Switch to dark' : 'Switch to light'"
                :on-click="() => { mode = mode === 'light' ? 'dark' : 'light'; }">
                <template #icon>
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"
                    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <template v-if="mode === 'light'">
                      <circle cx="12" cy="12" r="5" />
                      <path d="M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
                    </template>
                    <path v-else d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                </template>
              </Button>
            </div>
          </template>
        </SideNav>

        <div class="mobile-prototypes__compact-nav">
          <DropdownMenu :button="{label: selected?.name ?? 'Mobile Prototypes', variant: 'ghost', size: 'sm'}"
            :items="compactItems" has-chevron />
          <DropdownMenu :button="{label: themeLabel, variant: 'ghost', size: 'sm'}" :items="themeItems" has-chevron />
          <Button variant="ghost" size="sm" :label="mode === 'light' ? 'Switch to dark' : 'Switch to light'"
            :on-click="() => { mode = mode === 'light' ? 'dark' : 'light'; }" />
        </div>

        <main v-if="!selected" class="mobile-prototypes__gallery">
          <div class="mobile-prototypes__catalog">
            <Heading :level="1">Mobile Interaction Prototypes</Heading>
            <Text type="body" color="secondary" class="mobile-prototypes__intro">
              Interactive prototypes of the expected mobile behavior for each component in the migration table.
              Tap a card to open it in a phone frame, or use the theme and light/dark controls to check across themes.
            </Text>
            <section v-for="group in categories" :key="group.category" class="mobile-prototypes__section">
              <div class="mobile-prototypes__section-header">
                <Badge :label="group.category" :variant="categoryVariant(group.category)" />
                <Text type="supporting">{{ group.entries.length }} components</Text>
              </div>
              <div class="mobile-prototypes__cards">
                <ClickableCard v-for="item in group.entries" :key="item.id" :label="item.name" :on-click="() => select(item.id)">
                  <div class="mobile-prototypes__card-content">
                    <div class="mobile-prototypes__card-title">
                      <Text type="body" weight="semibold">{{ item.name }}</Text>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
                    </div>
                    <Text type="supporting" :max-lines="3">{{ item.change }}</Text>
                  </div>
                </ClickableCard>
              </div>
            </section>
          </div>
        </main>

        <main v-else :key="selected.id" class="mobile-prototypes__detail">
          <aside class="mobile-prototypes__information" :aria-label="`${selected.name} prototype details`">
            <div class="mobile-prototypes__name">
              <Heading :level="2">{{ selected.name }}</Heading>
              <Badge :label="selected.category" :variant="categoryVariant(selected.category)" />
            </div>
            <template v-if="selected.features">
              <Text type="label">Features</Text>
              <div v-for="feature in selected.features" :key="feature.title" class="mobile-prototypes__feature">
                <Text type="body" weight="semibold">{{ feature.title }}</Text>
                <Text type="supporting" color="secondary">{{ feature.description }}</Text>
              </div>
            </template>
            <template v-else>
              <div class="mobile-prototypes__text">
                <Text type="label">Change</Text>
                <Text type="body" color="secondary">{{ selected.change }}</Text>
              </div>
              <div class="mobile-prototypes__text">
                <Text type="label">Interaction to build</Text>
                <Text type="body" color="secondary">{{ selected.interaction }}</Text>
              </div>
            </template>
          </aside>

          <section class="mobile-prototypes__stage" :aria-label="`${selected.name} device previews`">
            <div class="mobile-prototypes__previews" :class="{'mobile-prototypes__previews--centered': !analysis}">
              <template v-if="implementation">
                <div class="mobile-prototypes__devices">
                  <div class="mobile-prototypes__device">
                    <Text type="supporting">Phone · 390px</Text>
                    <PrototypeFrame><component :is="implementation.demo" :id="selected.id" /></PrototypeFrame>
                  </div>
                  <div v-if="selected.showTablet" class="mobile-prototypes__device mobile-prototypes__device--tablet">
                    <Text type="supporting">{{ selected.tabletCaption ?? 'Tablet' }}</Text>
                    <PrototypeFrame tablet :tall="selected.tabletTall">
                      <component :is="implementation.demo" :id="selected.id" tablet />
                    </PrototypeFrame>
                  </div>
                </div>
                <div v-if="alternate" class="mobile-prototypes__alternative">
                  <Text v-if="selected.altLabel" type="large" weight="semibold">{{ selected.altLabel }}</Text>
                  <div class="mobile-prototypes__devices">
                    <div class="mobile-prototypes__device">
                      <Text type="supporting">{{ selected.altCaption ?? 'Phone · 390px' }}</Text>
                      <PrototypeFrame><component :is="implementation.demo" :id="selected.id" alternate /></PrototypeFrame>
                    </div>
                    <div v-if="selected.showTablet" class="mobile-prototypes__device mobile-prototypes__device--tablet">
                      <Text type="supporting">{{ selected.altTabletCaption ?? 'Tablet' }}</Text>
                      <PrototypeFrame tablet><component :is="implementation.demo" :id="selected.id" tablet alternate /></PrototypeFrame>
                    </div>
                  </div>
                </div>
                <div v-if="analysis && selected.hasAnalysis" class="mobile-prototypes__analysis">
                  <component :is="analysis" :id="selected.id" />
                </div>
                <Button v-if="(selected.hasAlternative && !alternate) || (selected.hasAnalysis && !analysis)"
                  label="Open the complete official prototype" :href="`${official}?p=${encodeURIComponent(selected.id)}`" variant="ghost" />
              </template>
              <Button v-else label="Open official prototype" :href="`${official}?p=${encodeURIComponent(selected.id)}`" variant="secondary" />
            </div>
          </section>
        </main>
      </div>
    </LayerProvider>
  </Theme>
</template>

<style scoped>
.mobile-prototypes { display: flex; block-size: 100dvh; overflow: hidden;
  background: var(--color-background-body); color: var(--color-text-primary); }
.mobile-prototypes__nav { block-size: 100%; flex-shrink: 0; }
.mobile-prototypes__theme-controls { display: flex; align-items: center; gap: 6px; padding: 4px 2px; }
.mobile-prototypes__theme-controls > div { flex: 1; min-inline-size: 0; }
.mobile-prototypes__compact-nav { display: none; }
.mobile-prototypes__gallery { flex: 1; min-inline-size: 0; overflow: auto; }
.mobile-prototypes__catalog { display: flex; flex-direction: column; gap: 8px; max-inline-size: 1080px;
  margin-inline: auto; padding: 28px 20px 64px; }
.mobile-prototypes__intro { max-inline-size: 680px; }
.mobile-prototypes__section { display: flex; flex-direction: column; gap: 12px; margin-block-start: 24px; }
.mobile-prototypes__section-header { display: flex; align-items: center; gap: 10px; }
.mobile-prototypes__cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(248px, 100%), 1fr)); gap: 12px; }
.mobile-prototypes__card-content { display: grid; gap: 8px; }
.mobile-prototypes__card-title { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.mobile-prototypes__card-title svg { flex-shrink: 0; color: var(--color-icon-secondary); }
.mobile-prototypes__detail { display: flex; flex: 1; min-inline-size: 0; overflow: hidden; }
.mobile-prototypes__information { display: flex; flex: 0 0 320px; flex-direction: column; gap: 16px;
  max-inline-size: 32%; overflow: auto; border-inline-end: 1px solid var(--color-border-emphasized);
  padding: 24px; background: var(--color-background-surface); }
.mobile-prototypes__name, .mobile-prototypes__feature, .mobile-prototypes__text { display: flex; flex-direction: column; }
.mobile-prototypes__name { align-items: flex-start; gap: 8px; }
.mobile-prototypes__feature { gap: 2px; }
.mobile-prototypes__text { gap: 6px; }
.mobile-prototypes__stage { flex: 1; min-inline-size: 0; overflow: auto;
  background: radial-gradient(circle at 50% 30%, var(--color-background-surface), var(--color-background-body)); }
.mobile-prototypes__previews { display: flex; flex-direction: column; align-items: center; gap: 32px; padding: 24px; }
.mobile-prototypes__previews--centered { min-block-size: 100%; justify-content: center; }
.mobile-prototypes__devices { display: flex; flex-wrap: wrap; gap: 40px; justify-content: center; align-items: flex-start; inline-size: 100%; }
.mobile-prototypes__device { display: flex; flex-direction: column; align-items: center; gap: 10px; max-inline-size: 100%; }
.mobile-prototypes__device--tablet { flex: 1 1 520px; min-inline-size: 0; max-inline-size: 900px; }
.mobile-prototypes__alternative { display: flex; flex-direction: column; gap: 16px; inline-size: 100%; padding-block-start: 8px;
  margin-block-start: 8px; border-block-start: 1px solid var(--color-border-emphasized); }
.mobile-prototypes__analysis { inline-size: 100%; max-inline-size: 820px; padding-block-end: 24px; }
@media (max-width: 860px) {
  .mobile-prototypes { flex-direction: column; }
  .mobile-prototypes__nav { display: none; }
  .mobile-prototypes__compact-nav { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 8px;
    border-block-end: 1px solid var(--color-border); }
  .mobile-prototypes__detail { display: block; overflow-y: auto; }
  .mobile-prototypes__information { max-inline-size: none; border-inline-end: 0; }
  .mobile-prototypes__previews { min-block-size: 0; padding-inline: 12px; }
}
</style>
