<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Link} from '@syntrofic/core/Link';
import {Card} from '@syntrofic/core/Card';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {Divider} from '@syntrofic/core/Divider';
import {Popover} from '@syntrofic/core/Popover';
import {SelectableCard} from '@syntrofic/core/SelectableCard';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {Theme, useTheme, type DefinedTheme} from '@syntrofic/core/theme';
import {compressCode} from '../playground/compress';
import {navigate, useRoute, useSiteSection} from '../router';
import {SITE_THEMES} from '../data/themes';
import {ICON_MOON, ICON_SUN} from '../site/icons';
import ThemeShowcaseStore from '../components/themes/ThemeShowcaseStore.vue';
import {getThemeShowcaseContent} from '../components/themes/themeShowcaseContent';
import showcaseSource from '../components/themes/ThemeShowcaseStore.vue?raw';

const DEFAULT_THEME = 'neutral';
const EXPLORER_THEMES = SITE_THEMES.filter(theme => theme.name !== 'chocolate');
const {path} = useRoute();
useSiteSection('themes');
const siteTheme = useTheme();

function queryTheme(rawPath: string): string {
  const query = rawPath.split('?', 2)[1]?.split('#', 1)[0] ?? '';
  const slug = new URLSearchParams(query).get('theme');
  return EXPLORER_THEMES.some(theme => theme.name === slug) ? slug! : DEFAULT_THEME;
}
function routeSlug(rawPath: string): string | undefined {
  const match = /^\/themes\/([^/?#]+)/.exec(rawPath);
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}
const initialSlug = routeSlug(path.value);
const selectedName = ref(initialSlug && EXPLORER_THEMES.some(t => t.name === initialSlug) ? initialSlug : queryTheme(path.value));
if (initialSlug) navigate(`/themes?theme=${encodeURIComponent(selectedName.value)}`, {replace: true});

const selected = computed(() => EXPLORER_THEMES.find(theme => theme.name === selectedName.value) ?? EXPLORER_THEMES[0]!);
const previewTheme = computed<DefinedTheme>(() => ({name: selected.value.name, __built: true, tokens: {}}));
const localMode = ref<'light' | 'dark' | null>(null);
const mode = computed<'light' | 'dark'>(() => localMode.value ?? siteTheme.mode);
const modeToggleLabel = computed(() => mode.value === 'light' ? 'Switch preview to dark mode' : 'Switch preview to light mode');
const modeIcon = computed(() => mode.value === 'light' ? ICON_MOON : ICON_SUN);
function toggleMode() { localMode.value = mode.value === 'light' ? 'dark' : 'light'; }

function selectTheme(slug: string) {
  selectedName.value = EXPLORER_THEMES.some(theme => theme.name === slug) ? slug : DEFAULT_THEME;
  navigate(selectedName.value === DEFAULT_THEME ? '/themes' : `/themes?theme=${encodeURIComponent(selectedName.value)}`, {replace: true});
}
watch(() => path.value, value => {
  const slug = queryTheme(value);
  if (slug !== selectedName.value) selectedName.value = slug;
});

function label(theme: {name: string; displayName: string}) {
  // Official picker shows lowercase "matcha"; unpublished theme-matcha keeps "Matcha".
  if (theme.name === 'matcha') return 'matcha';
  return theme.displayName.replace(/^Theme:\s*/, '').replace(/\s*Theme$/, '') || theme.displayName;
}
const options = EXPLORER_THEMES.map(theme => ({value: theme.name, label: label(theme)}));
const pickerImage = (slug: string) => `/images/theme-${slug}-picker.png`;
const displayName = computed(() => selected.value.name.charAt(0).toUpperCase() + selected.value.name.slice(1));
const command = computed(() => `npx @astryxdesign/cli theme add ${selected.value.name}`);
const playgroundHref = computed(() => `#/playground?theme=${encodeURIComponent(selected.value.name)}&code=${compressCode(showcaseSource)}`);
const showcaseContent = computed(() => getThemeShowcaseContent(selected.value.name));

const carouselRef = ref<HTMLElement>();
const showMobileBar = ref(false);
let observer: IntersectionObserver | undefined;
onMounted(() => {
  if (carouselRef.value) {
    observer = new IntersectionObserver(([entry]) => { showMobileBar.value = !entry.isIntersecting; }, {threshold: 0});
    observer.observe(carouselRef.value);
  }
  // Warm bespoke showcase photography so theme switches do not pop in.
  for (const slug of ['matcha', 'butter', 'stone', 'gothic', 'y2k']) {
    const content = getThemeShowcaseContent(slug);
    for (const src of Object.values(content?.images ?? {})) void (new Image().src = src);
  }
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <div class="s-page themes-page">
    <div class="site-container">
      <div class="themes-layout">
        <aside class="themes-sidebar" aria-label="Theme picker">
          <Card variant="default" :padding="0" class="themes-sidebar__card">
            <VStack :gap="4">
              <VStack :gap="5">
                <VStack :gap="2">
                  <HStack :gap="2" vAlign="center" class="themes-title-row">
                    <Heading :level="1" type="display-3" class="themes-title">Themes</Heading>
                    <Button variant="ghost" size="lg" is-icon-only :label="modeToggleLabel" :tooltip="modeToggleLabel" @click="toggleMode">
                      <template #icon><span class="themes-mode-icon" v-html="modeIcon" /></template>
                    </Button>
                  </HStack>
                  <VStack :gap="1">
                    <Text type="body" color="secondary">Astryx comes with a default theme built in. To make it your own, copy any theme you see here into a theme file you own.</Text>
                    <Link href="#/docs/theme" class-name="themes-docs-link">Learn how theming works</Link>
                  </VStack>
                </VStack>
                <VStack :gap="2" align="stretch">
                  <Popover label="Use this theme" :width="300">
                    <template #trigger="triggerProps">
                      <Button v-bind="triggerProps" variant="primary" size="lg" label="Use this theme" width="100%" />
                    </template>
                    <template #content>
                      <VStack :gap="2">
                        <Text type="body">Run this in a terminal in your project to add {{ displayName }} as a theme file you can edit.</Text>
                        <CodeBlock :code="command" language="bash" size="sm" container="section" width="100%" is-wrapped :has-language-label="false" class="themes-command" />
                      </VStack>
                    </template>
                  </Popover>
                  <Button variant="secondary" size="lg" label="Try in Playground" :href="playgroundHref" width="100%" />
                </VStack>
              </VStack>
              <Divider />
              <div class="themes-list">
                <SelectableCard v-for="theme in EXPLORER_THEMES" :key="theme.name" :label="`Preview ${label(theme)} theme`"
                  :is-selected="theme.name === selectedName" :padding="0" variant="transparent" class="themes-picker-card"
                  @change="selectTheme(theme.name)">
                  <Theme :theme="{name: theme.name, __built: true, tokens: {}}" mode="light">
                    <div class="themes-picker-surface" :style="{backgroundImage: `url(${pickerImage(theme.name)})`}">
                      <Text type="display-3" weight="bold" class="themes-picker-label themes-picker-label--accent">{{ label(theme) }}</Text>
                    </div>
                  </Theme>
                </SelectableCard>
              </div>
            </VStack>
          </Card>
        </aside>

        <div class="themes-right">
          <div class="themes-mobile-context">
            <VStack :gap="2" h-align="center">
              <HStack :gap="2" vAlign="center" class="themes-title-row">
                <Heading :level="1" type="display-2" justify="center" class="themes-title">Themes</Heading>
                <Button variant="ghost" size="lg" is-icon-only :label="modeToggleLabel" :tooltip="modeToggleLabel" @click="toggleMode">
                  <template #icon><span class="themes-mode-icon" v-html="modeIcon" /></template>
                </Button>
              </HStack>
              <VStack :gap="1" h-align="center">
                <Text type="body" color="secondary" justify="center">Astryx comes with a default theme built in. To make it your own, copy any theme you see here into a theme file you own.</Text>
                <Link href="#/docs/theme" class-name="themes-docs-link">Learn how theming works</Link>
              </VStack>
            </VStack>
            <VStack :gap="2" align="stretch" class="themes-mobile-actions">
              <Popover label="Use this theme" :width="300">
                <template #trigger="triggerProps"><Button v-bind="triggerProps" variant="primary" size="lg" label="Use this theme" width="100%" /></template>
                <template #content>
                  <VStack :gap="2">
                    <Text type="body">Run this in a terminal in your project to add {{ displayName }} as a theme file you can edit.</Text>
                    <CodeBlock :code="command" language="bash" size="sm" container="section" width="100%" is-wrapped :has-language-label="false" class="themes-command" />
                  </VStack>
                </template>
              </Popover>
              <Button variant="secondary" size="lg" label="Try in Playground" :href="playgroundHref" width="100%" />
            </VStack>
          </div>

          <div ref="carouselRef" class="themes-mobile-carousel" aria-label="Themes">
            <div v-for="theme in EXPLORER_THEMES" :key="theme.name" class="themes-mobile-carousel__item">
              <SelectableCard :label="`Preview ${label(theme)} theme`" :is-selected="theme.name === selectedName"
                :padding="0" variant="transparent" class="themes-picker-card" @change="selectTheme(theme.name)">
                <Theme :theme="{name: theme.name, __built: true, tokens: {}}" mode="light">
                  <div class="themes-picker-surface" :style="{backgroundImage: `url(${pickerImage(theme.name)})`}">
                    <Text type="display-3" weight="bold" class="themes-picker-label themes-picker-label--mobile themes-picker-label--accent">{{ label(theme) }}</Text>
                  </div>
                </Theme>
              </SelectableCard>
            </div>
          </div>

          <div class="themes-mobile-bar" :data-visible="showMobileBar">
            <div class="themes-mobile-bar__selector"><Selector label="Theme" is-label-hidden size="sm" placement="above" :options="options" :value="selectedName" @update:value="selectTheme(String($event ?? 'neutral'))" /></div>
            <Button variant="ghost" size="sm" is-icon-only :label="modeToggleLabel" :tooltip="modeToggleLabel" @click="toggleMode">
              <template #icon><span class="themes-mode-icon" v-html="modeIcon" /></template>
            </Button>
          </div>

          <div class="themes-preview">
            <Card :padding="0" class="themes-preview__card">
              <Theme :key="selected.name" :theme="previewTheme" :mode="mode">
                <ThemeShowcaseStore v-bind="showcaseContent ?? {}" />
              </Theme>
            </Card>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.themes-page { background: var(--color-background-surface); }
.themes-layout { display: flex; align-items: flex-start; gap: var(--spacing-6); padding-block: var(--spacing-6) var(--spacing-10); }
@media (min-width: 901px) {
  /* Official desktop gap from store section to site footer is 24px, not spacing-10 (40). */
  .themes-layout { padding-block-end: var(--spacing-6); }
}
.themes-sidebar { flex: 0 0 auto; width: 260px; position: sticky; top: calc(var(--appshell-header-height, 48px) + var(--spacing-4)); max-height: calc(100dvh - var(--appshell-header-height, 48px) - var(--spacing-4) * 2); overflow-y: auto; }
.themes-sidebar__card { padding: var(--spacing-4); }
.themes-title-row { width: 100%; }
.themes-title { flex: 1; min-width: 0; }
.themes-mode-icon { display: inline-flex; width: 16px; height: 16px; }
.themes-mode-icon :deep(svg) { width: 16px; height: 16px; display: block; }
.themes-docs-link { align-self: flex-start; }
.themes-command { width: 100%; border-radius: var(--radius-element); background: var(--color-background-muted); }
.themes-list { display: flex; flex-direction: column; gap: var(--spacing-2); }
.themes-picker-card { width: 100%; }
.themes-picker-surface { height: 120px; padding: var(--spacing-4); border-radius: 12px; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; background-color: var(--color-background-surface); background-size: cover; background-position: center; background-repeat: no-repeat; }
.themes-picker-label { font-size: 24px; line-height: 1.2; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; position: relative; z-index: 1; }
.themes-picker-label--mobile { font-size: 20px; }
.themes-picker-label--accent { color: var(--color-accent); }
.themes-right { flex: 1 1 0; min-width: 0; width: 100%; display: flex; flex-direction: column; gap: var(--spacing-8); }
.themes-mobile-context,
.themes-mobile-carousel,
.themes-mobile-bar { display: none; }
.themes-preview { width: 100%; max-width: 1200px; margin-inline: auto; overflow: hidden; border-radius: var(--radius-container); }
.themes-preview__card { overflow: hidden; }
@media (max-width: 900px) {
  .themes-layout { flex-direction: column; }
  .themes-sidebar { display: none; }
  .themes-mobile-context { display: flex; flex-direction: column; gap: var(--spacing-5); }
  .themes-mobile-carousel { display: flex; width: 100%; gap: var(--spacing-3); overflow-x: auto; scroll-snap-type: x mandatory; }
  .themes-mobile-carousel__item { flex-shrink: 0; width: 140px; scroll-snap-align: start; }
  .themes-mobile-carousel__item .themes-picker-surface { height: 120px; }
  .themes-mobile-bar { display: flex; align-items: center; gap: var(--spacing-2); padding: var(--spacing-2); border-radius: var(--radius-full); border: var(--border-width) solid var(--color-border); background: var(--color-background-card); box-shadow: var(--shadow-high); position: fixed; bottom: var(--spacing-4); left: 0; right: 0; margin-inline: auto; z-index: 100; width: fit-content; max-width: calc(100vw - var(--spacing-4) * 2); opacity: 0; pointer-events: none; transition: opacity .2s ease; }
  .themes-mobile-bar[data-visible='true'] { opacity: 1; pointer-events: auto; }
  .themes-mobile-bar__selector { min-width: 160px; }
}
</style>
