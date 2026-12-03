<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/PlaygroundClient.tsx

/**
 * @file PlaygroundPage.vue
 * @input share-URL hash state (code/theme/template), the ported template
 *   registry, the built theme seeds
 * @output the interactive playground: Monaco code editor, sandboxed live
 *   preview, theme editor, share URLs
 * @position website /playground — the docsite's interactive playground,
 *   compiling Vue SFC code against @syntrofic/core (the documented
 *   compilation-target divergence; the shell UX mirrors upstream).
 */
import {computed, onBeforeUnmount, onMounted, reactive, ref, watch} from 'vue';
import {AppShell} from '@syntrofic/core/AppShell';
import {Button} from '@syntrofic/core/Button';
import {SideNav, SideNavHeading, SideNavItem, SideNavSection} from '@syntrofic/core/SideNav';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Text} from '@syntrofic/core/Text';
import {TopNav, TopNavHeading} from '@syntrofic/core/TopNav';
import {BRAND_MARK} from '../site/brandMarks';
import {usePreviewFrame} from '../playground/usePreviewFrame';
import {compressCode, decompressCode} from '../playground/compress';
import {DEFAULT_CODE} from '../playground/defaultCode';
import {
  DEFAULT_PLAYGROUND_THEME,
  PLAYGROUND_THEME_OPTIONS,
} from '../playground/previewThemes';
import {
  DEFAULT_CUSTOM_THEME,
  SPACING_PRESETS,
  COLOR_CATEGORIES,
  TYPOGRAPHY_CATEGORIES,
  customThemeDefinition,
  generateThemeCode,
  tokensForPrefixes,
  type CustomThemeState,
  type SpacingPreset,
} from '../playground/themeEditor';
import MonacoEditor from '../playground/MonacoEditor.vue';
import PreviewStage from '../playground/PreviewStage.vue';
import {
  CheckIcon,
  Code2Icon,
  CopyIcon,
  CrosshairIcon,
  DownloadIcon,
  Maximize2Icon,
  Minimize2Icon,
  MonitorIcon,
  MoonIcon,
  PaletteIcon,
  RotateCwIcon,
  SmartphoneIcon,
  SunIcon,
  WandSparklesIcon,
  ExternalLinkIcon,
} from '../playground/icons';
import {PORTED_TEMPLATES, getPortedTemplate} from '../data/portedTemplates';

// ———————— URL state ————————

/**
 * Share URLs live inside the hash route: `#/playground?code=<deflate>`.
 * The hash router strips the query for routing; we parse it here.
 */
function readPlaygroundQuery(): URLSearchParams {
  const hash = window.location.hash.replace(/^#/, '');
  const q = hash.indexOf('?');
  return new URLSearchParams(q >= 0 ? hash.slice(q + 1) : '');
}

function writeShareUrl(code: string): void {
  const compressed = compressCode(code);
  const url = new URL(window.location.href);
  url.hash = `#/playground?code=${compressed}`;
  window.history.replaceState(window.history.state, '', url);
}

// ———————— Initial seeding ————————

const initialQuery = readPlaygroundQuery();
const sharedCode = initialQuery.get('code');
const templateParam = initialQuery.get('template');
const themeParam = initialQuery.get('theme');

const seededTemplate = templateParam ? getPortedTemplate(templateParam) : undefined;

let initialCode = DEFAULT_CODE;
if (sharedCode) {
  initialCode = decompressCode(sharedCode) ?? DEFAULT_CODE;
}
// Template seeds load asynchronously (raw source glob) — applied on mount
// below, so the editor never flashes empty.

const initialTheme =
  themeParam && PLAYGROUND_THEME_OPTIONS.some(o => o.value === themeParam)
    ? themeParam
    : DEFAULT_PLAYGROUND_THEME;

// ———————— Editor state ————————

const code = ref(initialCode);
const activeTab = ref<'code' | 'theme'>('code');
type MobileTopTab = 'preview' | 'code' | 'theme';
const MOBILE_BREAKPOINT = '(max-width: 768px)';
const isMobile = ref(typeof window !== 'undefined' && window.matchMedia(MOBILE_BREAKPOINT).matches);
const mobileTab = ref<MobileTopTab>('code');
let mobileMql: MediaQueryList | null = null;
function syncMobile(event?: MediaQueryList | MediaQueryListEvent): void {
  const matches = event ? event.matches : window.matchMedia(MOBILE_BREAKPOINT).matches;
  isMobile.value = matches;
}
function handleMobileTabChange(tab: string): void {
  const next = tab as MobileTopTab;
  mobileTab.value = next;
  if (next === 'code' || next === 'theme') activeTab.value = next;
}

function selectCodeView(): void {
  activeTab.value = 'code';
  if (isMobile.value) mobileTab.value = 'code';
}
function selectThemeView(): void {
  activeTab.value = 'theme';
  if (isMobile.value) mobileTab.value = 'theme';
}
const showEditorPanel = computed(() => !isMobile.value || mobileTab.value !== 'preview');
const showPreviewPanel = computed(() => !isMobile.value || mobileTab.value === 'preview');
const themeName = ref(initialTheme);
const customTheme = reactive<CustomThemeState>({
  spacingPreset: DEFAULT_CUSTOM_THEME.spacingPreset,
  tokens: {},
});
const useCustomTheme = ref(false);
const monacoRef = ref<InstanceType<typeof MonacoEditor> | null>(null);

// ———————— Preview transport ————————

type BuildStatus = 'building' | 'finished' | 'error' | 'idle';
const buildStatus = ref<BuildStatus>('idle');
const previewError = ref<string | null>(null);
const finishedVisible = ref(false);
let finishedFadeTimer: ReturnType<typeof setTimeout> | undefined;
let startupTimer: ReturnType<typeof setTimeout> | undefined;
let hasEverRendered = false;
/** Set when the startup window elapses with no attested ready. */
const startupFailed = ref(false);

// The site chrome's light/dark mode arrives as a prop (WebsiteApp owns it).
// The preview has its own independent mode toggle, seeded from the site mode.
const props = defineProps<{mode?: 'light' | 'dark'}>();
const previewMode = ref<'light' | 'dark'>(props.mode ?? 'light');
watch(
  () => props.mode,
  m => {
    if (m) {
      previewMode.value = m;
      postTheme();
    }
  },
);

function markBuilding() {
  buildStatus.value = 'building';
  finishedVisible.value = false;
  if (finishedFadeTimer) clearTimeout(finishedFadeTimer);
}

function markFinished() {
  buildStatus.value = 'finished';
  finishedVisible.value = true;
  if (finishedFadeTimer) clearTimeout(finishedFadeTimer);
  // Upstream: the finished status fades after 5s (+ 0.5s transition).
  finishedFadeTimer = setTimeout(() => {
    finishedVisible.value = false;
    buildStatus.value = 'idle';
  }, 5500);
}

function markError(message: string) {
  buildStatus.value = 'error';
  previewError.value = message;
  if (finishedFadeTimer) clearTimeout(finishedFadeTimer);
}

const {frame, attachFrame, handleFrameLoad, post, restart} = usePreviewFrame({
  onMessage: event => {
    const data = event.data as {type?: string; error?: string; message?: string; code?: string};
    switch (data?.type) {
      case 'preview-ready':
        // The document is alive: cancel the startup window and ship the
        // current code + theme.
        if (startupTimer) clearTimeout(startupTimer);
        startupFailed.value = false;
        postCode(code.value);
        postTheme();
        break;
      case 'preview-rendered':
        hasEverRendered = true;
        previewError.value = null;
        markFinished();
        break;
      case 'preview-error':
        markError(data.error ?? data.message ?? 'Unknown preview error');
        break;
      case 'preview-edit-code':
        // The in-preview property editor (targeting) writes back into the
        // buffer. v2 surface; handled here so the protocol is complete.
        if (typeof data.code === 'string') {
          code.value = data.code;
        }
        break;
      default:
        break;
    }
  },
  onIssue: () => {
    armStartupTimeout();
  },
  onReplaced: () => {
    markBuilding();
  },
});

function armStartupTimeout() {
  if (startupTimer) clearTimeout(startupTimer);
  startupTimer = setTimeout(() => {
    if (!hasEverRendered) {
      startupFailed.value = true;
      markError('The preview did not start within 30 seconds. Rebuild to try again.');
    }
  }, 30000);
}

function postCode(value: string) {
  post({type: 'preview-code', code: value});
}

function postTheme() {
  const custom = useCustomTheme.value ? customThemeDefinition(customTheme) : null;
  post({
    type: 'preview-theme',
    mode: previewMode.value,
    theme: themeName.value,
    ...(custom ? {customTokens: custom.tokens} : {}),
  });
}

// ———————— Debounced editing ————————

let debounceTimer: ReturnType<typeof setTimeout> | undefined;
watch(code, value => {
  markBuilding();
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    postCode(value);
    writeShareUrl(value);
  }, 400);
});

watch([themeName, previewMode, useCustomTheme], () => {
  postTheme();
});
watch(
  () => ({...customTheme.tokens, preset: customTheme.spacingPreset}),
  () => {
    if (useCustomTheme.value) postTheme();
  },
  {deep: true},
);

// ———————— Viewport / fullscreen ————————

const viewport = ref<'desktop' | 'phone'>('desktop');
const fullscreen = ref(false);

// ———————— Resizable left panel ————————

const AUTOSAVE_KEY = 'astryx-playground-left-width';
const MIN_WIDTH = 340;
const MAX_WIDTH = 760;
const DEFAULT_WIDTH = 440;

function readWidth(): number {
  try {
    const stored = window.localStorage.getItem(AUTOSAVE_KEY);
    if (stored) {
      const px = Number(stored);
      if (Number.isFinite(px)) return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, px));
    }
  } catch {
    /* storage may be unavailable */
  }
  return DEFAULT_WIDTH;
}

const leftWidth = ref(DEFAULT_WIDTH);
const resizing = ref(false);

onMounted(() => {
  leftWidth.value = readWidth();
  armStartupTimeout();
  if (!sharedCode && seededTemplate) {
    seededTemplate.loadSource().then(source => {
      code.value = source;
    }).catch(() => {
      /* keep the default example when the seed fails to load */
    });
  }
  mobileMql = window.matchMedia(MOBILE_BREAKPOINT);
  syncMobile(mobileMql);
  mobileMql.addEventListener('change', syncMobile);
});
onBeforeUnmount(() => {
  mobileMql?.removeEventListener('change', syncMobile);
});

let dragState: {startX: number; startWidth: number} | null = null;
function onDividerDown(event: PointerEvent) {
  dragState = {startX: event.clientX, startWidth: leftWidth.value};
  resizing.value = true;
  (event.target as HTMLElement).setPointerCapture(event.pointerId);
  window.addEventListener('pointermove', onDividerMove);
  window.addEventListener('pointerup', onDividerUp, {once: true});
}
function onDividerMove(event: PointerEvent) {
  if (!dragState) return;
  const next = dragState.startWidth + (event.clientX - dragState.startX);
  leftWidth.value = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, next));
}
function onDividerUp() {
  dragState = null;
  resizing.value = false;
  window.removeEventListener('pointermove', onDividerMove);
  try {
    window.localStorage.setItem(AUTOSAVE_KEY, String(leftWidth.value));
  } catch {
    /* ignore */
  }
}

// ———————— Dropdowns / popover (lightweight, token-styled) ————————

const openMenu = ref<'themes' | 'templates' | 'export' | null>(null);
function toggleMenu(menu: 'themes' | 'templates' | 'export') {
  openMenu.value = openMenu.value === menu ? null : menu;
}
function closeMenus() {
  openMenu.value = null;
}
function onDocumentClick(event: MouseEvent) {
  if (!(event.target as HTMLElement).closest('.pg-menu-anchor')) {
    closeMenus();
  }
}
onMounted(() => document.addEventListener('click', onDocumentClick));
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick);
  if (debounceTimer) clearTimeout(debounceTimer);
  if (finishedFadeTimer) clearTimeout(finishedFadeTimer);
  if (startupTimer) clearTimeout(startupTimer);
});

const templateOptions = computed(() =>
  Object.entries(PORTED_TEMPLATES)
    .filter((entry): entry is [string, NonNullable<(typeof entry)[1]>] => Boolean(entry[1]))
    .map(([id, t]) => ({id, title: t.label})),
);

async function pickTemplate(id: string) {
  const template = getPortedTemplate(id);
  if (!template) return;
  try {
    code.value = await template.loadSource();
  } catch {
    /* leave the buffer unchanged when a template fails to load */
  }
  closeMenus();
}

function pickTheme(value: string) {
  themeName.value = value;
  useCustomTheme.value = false;
  closeMenus();
}

// ———————— Format ————————

function formatCode() {
  monacoRef.value?.format();
}

// ———————— Export ————————

const copied = ref(false);
async function copyShareUrl() {
  writeShareUrl(code.value);
  try {
    await navigator.clipboard.writeText(window.location.href);
    copied.value = true;
    setTimeout(() => (copied.value = false), 2000);
  } catch {
    /* clipboard unavailable in some embeds */
  }
}

function downloadTheme() {
  const source = generateThemeCode({...customTheme}, themeName.value);
  const blob = new Blob([source], {type: 'text/typescript'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${themeName.value}-theme.ts`;
  a.click();
  URL.revokeObjectURL(url);
  closeMenus();
}

// ———————— Theme editor panel state ————————

const tokenPanelTab = ref<'base' | 'components' | 'advanced'>('base');
const openCategory = ref<string | null>('surface');

function tokenValue(token: string): string {
  return customTheme.tokens[token] ?? '';
}
function setToken(token: string, value: string) {
  if (value) {
    customTheme.tokens[token] = value;
  } else {
    delete customTheme.tokens[token];
  }
  useCustomTheme.value = true;
}
function setSpacingPreset(preset: SpacingPreset) {
  customTheme.spacingPreset = preset;
  useCustomTheme.value = true;
}

// ———————— Misc ————————

function rebuild() {
  startupFailed.value = false;
  previewError.value = null;
  markBuilding();
  restart();
}
</script>

<template>
  <AppShell
    class="pg-appshell"
    variant="section"
    height="fill"
    :content-padding="0"
    :mobile-nav="isMobile ? false : {}">
    <!-- Out-of-flow community notice (compare hides .site-port-banner). -->
    <div class="site-port-banner pg-port-banner" role="note">
      <p class="site-port-banner__inner">
        <span class="site-port-banner__full">This is a community Vue 3 port of Meta’s open source <a href="https://astryx.atmeta.com/" target="_blank" rel="noopener noreferrer">Astryx</a> design system. It is not affiliated with Meta.</span>
        <span class="site-port-banner__short">Community Vue 3 port of <a href="https://astryx.atmeta.com/" target="_blank" rel="noopener noreferrer">Astryx</a>. Not affiliated with Meta.</span>
      </p>
    </div>
    <template #sideNav>
      <SideNav
        class="pg-side-nav"
        :collapsible="{isCollapsed: true, hasButton: false}">
        <template #header>
          <SideNavHeading heading="Home" heading-href="#/">
            <template #icon><span class="pg-brand-mark" v-html="BRAND_MARK" /></template>
          </SideNavHeading>
        </template>
        <SideNavSection title="Playground views" is-header-hidden>
          <SideNavItem
            label="Code Editor"
            :is-selected="activeTab === 'code'"
            :on-click="selectCodeView">
            <template #icon><Code2Icon :size="16" /></template>
          </SideNavItem>
          <SideNavItem
            label="Theme Editor"
            :is-selected="activeTab === 'theme'"
            :on-click="selectThemeView">
            <template #icon><PaletteIcon :size="16" /></template>
          </SideNavItem>
        </SideNavSection>
      </SideNav>
    </template>
  <div class="pg-shell" :class="{'pg-shell--fullscreen': fullscreen}">
    <!-- Official mobile chrome is AppShell topNav. We render the same TopNav
         in-flow so desktop AppShell stays headerless (official has no topNav
         on desktop). -->
    <div v-if="isMobile" class="pg-mobile-top">
      <TopNav label="Playground navigation">
        <template #heading>
          <TopNavHeading heading-href="#/" logo-label="Astryx">
            <template #logo><span class="pg-brand-mark" v-html="BRAND_MARK" /></template>
          </TopNavHeading>
        </template>
        <template #centerContent>
          <TabList :value="mobileTab" size="sm" aria-label="Playground views" @update:value="handleMobileTabChange">
            <Tab value="preview" label="Preview" is-label-hidden>
              <template #icon><MonitorIcon :size="14" /></template>
            </Tab>
            <Tab value="code" label="Code" is-label-hidden>
              <template #icon><Code2Icon :size="14" /></template>
            </Tab>
            <Tab value="theme" label="Theme" is-label-hidden>
              <template #icon><PaletteIcon :size="14" /></template>
            </Tab>
          </TabList>
        </template>
        <template #endContent>
          <Button :label="copied ? '✓ Copied' : 'Share'" variant="primary" size="md" @click="copyShareUrl" />
        </template>
      </TopNav>
    </div>
    <div class="pg-body">
    <!-- ———————— Left panel: editor ———————— -->
    <div
      class="pg-left"
      :style="{width: fullscreen || isMobile ? '100%' : `${leftWidth}px`}"
      v-show="showEditorPanel && !fullscreen">
      <div class="pg-left-header" :class="{'pg-left-header--mobile': isMobile}" v-if="!isMobile || activeTab === 'code'">
        <!-- Official: desktop has the Playground title; mobile has format only. -->
        <h3 v-if="!isMobile" class="pg-title">Playground</h3>
        <div class="pg-left-header-actions">
          <!-- Upstream's Format action is icon-only (aria-label + tooltip). -->
          <button type="button" class="pg-chrome-button" title="Format code" aria-label="Format code" :disabled="activeTab !== 'code'" @click="formatCode">
            <WandSparklesIcon :size="16" />
          </button>

          <div v-if="!isMobile" class="pg-menu-anchor">
            <button type="button" class="pg-chrome-button" @click.stop="toggleMenu('themes')">
              <PaletteIcon :size="16" />
              <span>Themes</span>
            </button>
            <div v-if="openMenu === 'themes'" class="pg-menu" role="menu">
              <button
                v-for="option in PLAYGROUND_THEME_OPTIONS"
                :key="option.value"
                type="button"
                class="pg-menu-item"
                :class="{'pg-menu-item--active': themeName === option.value && !useCustomTheme}"
                role="menuitem"
                @click="pickTheme(option.value)">
                {{ option.label }}
              </button>
            </div>
          </div>

          <div v-if="!isMobile" class="pg-menu-anchor">
            <button type="button" class="pg-chrome-button" @click.stop="toggleMenu('templates')">
              <Code2Icon :size="16" />
              <span>Templates</span>
            </button>
            <div v-if="openMenu === 'templates'" class="pg-menu pg-menu--scroll" role="menu">
              <button
                v-for="option in templateOptions"
                :key="option.id"
                type="button"
                class="pg-menu-item"
                role="menuitem"
                @click="pickTemplate(option.id)">
                {{ option.title }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-show="activeTab === 'code'" class="pg-editor-pane">
        <MonacoEditor ref="monacoRef" v-model="code" :mode="props.mode ?? 'light'" />
      </div>

      <div v-show="activeTab === 'theme'" class="pg-theme-pane">
        <div class="pg-tabs pg-tabs--sub" role="tablist">
          <button
            v-for="tab in ([
              ['base', 'Base Styles'],
              ['components', 'Components'],
              ['advanced', 'Advanced'],
            ] as const)"
            :key="tab[0]"
            type="button"
            role="tab"
            class="pg-tab pg-tab--small"
            :class="{'pg-tab--active': tokenPanelTab === tab[0]}"
            :aria-selected="tokenPanelTab === tab[0]"
            @click="tokenPanelTab = tab[0]">
            {{ tab[1] }}
          </button>
        </div>

        <div v-if="tokenPanelTab === 'base'" class="pg-theme-scroll">
          <section class="pg-theme-section">
            <h3 class="pg-theme-heading">Spacing</h3>
            <div class="pg-preset-row">
              <button
                v-for="preset in SPACING_PRESETS"
                :key="preset.value"
                type="button"
                class="pg-preset"
                :class="{'pg-preset--active': customTheme.spacingPreset === preset.value}"
                @click="setSpacingPreset(preset.value)">
                {{ preset.label }}
              </button>
            </div>
          </section>

          <section v-for="cat in COLOR_CATEGORIES" :key="cat.key" class="pg-theme-section">
            <button type="button" class="pg-theme-heading pg-theme-heading--button" @click="openCategory = openCategory === cat.key ? null : cat.key">
              <span>{{ openCategory === cat.key ? '▾' : '▸' }} {{ cat.label }} colors</span>
            </button>
            <div v-if="openCategory === cat.key" class="pg-token-list">
              <label v-for="token in tokensForPrefixes(cat.prefixes)" :key="token" class="pg-token-row">
                <span class="pg-token-name" :title="token">{{ token }}</span>
                <input
                  class="pg-token-input"
                  type="text"
                  :value="tokenValue(token)"
                  placeholder="inherit"
                  @input="setToken(token, ($event.target as HTMLInputElement).value)" />
              </label>
            </div>
          </section>

          <section v-for="cat in TYPOGRAPHY_CATEGORIES" :key="cat.key" class="pg-theme-section">
            <button type="button" class="pg-theme-heading pg-theme-heading--button" @click="openCategory = openCategory === cat.key ? null : cat.key">
              <span>{{ openCategory === cat.key ? '▾' : '▸' }} {{ cat.label }}</span>
            </button>
            <div v-if="openCategory === cat.key" class="pg-token-list">
              <label v-for="token in tokensForPrefixes(cat.prefixes)" :key="token" class="pg-token-row">
                <span class="pg-token-name" :title="token">{{ token }}</span>
                <input
                  class="pg-token-input"
                  type="text"
                  :value="tokenValue(token)"
                  placeholder="inherit"
                  @input="setToken(token, ($event.target as HTMLInputElement).value)" />
              </label>
            </div>
          </section>
        </div>

        <div v-else-if="tokenPanelTab === 'components'" class="pg-theme-scroll">
          <p class="pg-theme-note">
            Component overrides mirror upstream's per-component editor. This v1
            surface applies token-level overrides; per-component slots are a v2
            remainder documented in the playground README.
          </p>
        </div>

        <div v-else class="pg-theme-scroll">
          <p class="pg-theme-note">
            Advanced mode edits the raw <code>defineTheme</code> input. The export
            popover downloads the current custom theme as a theme package source
            file.
          </p>
          <pre class="pg-theme-json">{{ JSON.stringify(customThemeDefinition(customTheme), null, 2) }}</pre>
        </div>
      </div>
    </div>

    <!-- ———————— Divider ———————— -->
    <div
      v-show="!fullscreen && !isMobile"
      class="pg-divider"
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize editor panel"
      :class="{'pg-divider--active': resizing}"
      @pointerdown="onDividerDown" />

    <!-- ———————— Right panel: preview ———————— -->
    <div class="pg-right" v-show="showPreviewPanel">
      <div v-if="!isMobile" class="pg-toolbar">
        <div class="pg-toolbar-group">
          <button
            type="button"
            class="pg-icon-button"
            title="Toggle light/dark"
            @click="previewMode = previewMode === 'dark' ? 'light' : 'dark'">
            <SunIcon v-if="previewMode === 'dark'" :size="16" />
            <MoonIcon v-else :size="16" />
          </button>

          <div class="pg-segmented" role="group" aria-label="Viewport">
            <button
              type="button"
              class="pg-segment"
              :class="{'pg-segment--active': viewport === 'desktop'}"
              title="Desktop viewport"
              @click="viewport = 'desktop'">
              <MonitorIcon :size="16" />
            </button>
            <button
              type="button"
              class="pg-segment"
              :class="{'pg-segment--active': viewport === 'phone'}"
              title="Phone viewport"
              @click="viewport = 'phone'">
              <SmartphoneIcon :size="16" />
            </button>
          </div>

          <button
            type="button"
            class="pg-icon-button"
            :title="fullscreen ? 'Exit fullscreen' : 'Fullscreen'"
            @click="fullscreen = !fullscreen">
            <Minimize2Icon v-if="fullscreen" :size="16" />
            <Maximize2Icon v-else :size="16" />
          </button>

          <button
            type="button"
            class="pg-icon-button"
            title="Rebuild preview"
            @click="rebuild">
            <RotateCwIcon :size="16" />
          </button>
        </div>

        <div class="pg-toolbar-group">
          <span
            class="pg-status"
            :class="{
              'pg-status--building': buildStatus === 'building',
              'pg-status--error': buildStatus === 'error',
              'pg-status--finished': finishedVisible,
            }">
            <span class="pg-status-dot" />
            <!-- Upstream labels: 'Building…' / 'Build finished' / error; the
                 idle state renders no status text at all. -->
            <span v-if="buildStatus === 'building'">Building…</span>
            <span v-else-if="buildStatus === 'error'">Error</span>
            <span v-else-if="finishedVisible">Build finished</span>
          </span>

          <button v-if="buildStatus === 'error'" type="button" class="pg-chrome-button" @click="rebuild">
            Rebuild
          </button>

          <div class="pg-menu-anchor">
            <button type="button" class="pg-export-button" @click.stop="toggleMenu('export')">
              <span>Export</span>
              <ExternalLinkIcon :size="16" />
            </button>
            <div v-if="openMenu === 'export'" class="pg-menu pg-menu--right" role="menu">
              <button type="button" class="pg-menu-item" role="menuitem" @click="copyShareUrl">
                <CopyIcon v-if="!copied" :size="14" />
                <CheckIcon v-else :size="14" />
                <span>{{ copied ? 'Copied!' : 'Copy share URL' }}</span>
              </button>
              <button type="button" class="pg-menu-item" role="menuitem" @click="downloadTheme">
                <DownloadIcon :size="14" />
                <span>Download theme</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="previewError" class="pg-error-banner">
        <pre class="pg-error-text">{{ previewError }}</pre>
      </div>

      <Text type="supporting" color="secondary" class="pg-preview-notice">
        Ephemeral preview: no local storage or parent-page access.
        Reloading or navigating the preview resets runtime state, then
        restores your code and theme.
      </Text>

      <PreviewStage
        v-if="frame"
        :key="frame.key"
        :src="frame.src"
        :generation="frame.key"
        :viewport="isMobile ? 'phone' : viewport"
        :fullscreen="fullscreen"
        :resizing="resizing"
        @frame-load="handleFrameLoad"
        @frame-mounted="attachFrame" />
    </div>
    </div>
  </div>
  </AppShell>
</template>

<style scoped>
.pg-appshell {
  min-height: 100dvh;
  height: 100dvh;
}
.pg-appshell :deep(.astryx-app-shell),
.pg-appshell :deep(.astryx-app-shell-content),
.pg-appshell :deep(.astryx-app-shell-layout-content) {
  min-height: 100%;
  height: 100%;
}
.pg-port-banner {
  position: fixed;
  inset-inline: 0;
  inset-block-start: 0;
  z-index: 20;
}
.pg-brand-mark {
  display: block;
  width: 24px;
  height: 24px;
  color: var(--astryx-color-brand, var(--color-brand));
}
.pg-brand-mark :deep(svg) {
  display: block;
  width: 24px;
  height: 24px;
}
.pg-shell {
  display: flex;
  flex-direction: column;
  min-height: 0;
  /* Official playground AppShell is full-viewport; no 48px site TopNav. */
  height: 100%;
  margin-block-start: 0;
  overflow: hidden;
}
.pg-mobile-top {
  flex-shrink: 0;
}
.pg-body {
  display: flex;
  flex: 1;
  min-height: 0;
  min-width: 0;
}
.pg-left-header--mobile {
  justify-content: flex-end;
}
.pg-preview-notice {
  flex-shrink: 0;
  padding-inline: var(--spacing-4, 16px);
  padding-block-end: var(--spacing-2, 8px);
}
.pg-export-button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding-inline: 12px 10px;
  border: 0;
  border-radius: 999px;
  background: var(--astryx-color-background-primary, #1a1a1a);
  color: var(--astryx-color-text-on-primary, #fff);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
}
.pg-export-button:hover {
  filter: brightness(1.08);
}

/* ———————— Left panel ———————— */

.pg-left {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex-shrink: 0;
  border-inline-end: 1px solid var(--astryx-color-border-secondary, rgba(0, 0, 0, 0.1));
  background: var(--astryx-color-surface-default, #fff);
}

.pg-left-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  border-block-end: 1px solid var(--astryx-color-border-secondary, rgba(0, 0, 0, 0.1));
}

.pg-title {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--astryx-color-text-primary, inherit);
}

.pg-left-header-actions {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.pg-tabs {
  display: flex;
  gap: 0.25rem;
  padding: 0.375rem 0.75rem 0;
  border-block-end: 1px solid var(--astryx-color-border-secondary, rgba(0, 0, 0, 0.1));
}

.pg-tabs--sub {
  padding-inline: 0.5rem;
}

.pg-tab {
  appearance: none;
  border: 0;
  background: none;
  font: inherit;
  font-size: 0.8125rem;
  padding: 0.375rem 0.625rem;
  cursor: pointer;
  color: var(--astryx-color-text-secondary, #555);
  border-block-end: 2px solid transparent;
  margin-block-end: -1px;
}

.pg-tab--small {
  font-size: 0.75rem;
  padding: 0.25rem 0.5rem;
}

.pg-tab--icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.375rem 0.5rem;
}

.pg-tab--active {
  color: var(--astryx-color-text-primary, inherit);
  font-weight: 600;
  border-block-end-color: var(--astryx-color-accent-default, #6e56cf);
}

.pg-editor-pane {
  flex: 1;
  min-height: 0;
  display: flex;
}

.pg-theme-pane {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.pg-theme-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 0.75rem;
}

.pg-theme-section {
  margin-block-end: 1rem;
}

.pg-theme-heading {
  font-size: 0.8125rem;
  font-weight: 600;
  margin: 0 0 0.5rem;
}

.pg-theme-heading--button {
  appearance: none;
  border: 0;
  background: none;
  font: inherit;
  cursor: pointer;
  padding: 0.25rem 0;
  color: inherit;
  width: 100%;
  text-align: start;
}

.pg-preset-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
}

.pg-preset {
  appearance: none;
  border: 1px solid var(--astryx-color-border-secondary, rgba(0, 0, 0, 0.15));
  background: none;
  font: inherit;
  font-size: 0.75rem;
  padding: 0.25rem 0.625rem;
  border-radius: var(--astryx-corner-radius-md, 0.375rem);
  cursor: pointer;
  color: inherit;
}

.pg-preset--active {
  border-color: var(--astryx-color-accent-default, #6e56cf);
  color: var(--astryx-color-accent-default, #6e56cf);
  font-weight: 600;
}

.pg-token-list {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.pg-token-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.pg-token-name {
  flex: 1;
  font-family: ui-monospace, monospace;
  font-size: 0.6875rem;
  color: var(--astryx-color-text-secondary, #555);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pg-token-input {
  width: 9rem;
  font: inherit;
  font-size: 0.75rem;
  font-family: ui-monospace, monospace;
  padding: 0.25rem 0.375rem;
  border: 1px solid var(--astryx-color-border-secondary, rgba(0, 0, 0, 0.15));
  border-radius: var(--astryx-corner-radius-sm, 0.25rem);
  background: var(--astryx-color-surface-default, #fff);
  color: inherit;
}

.pg-theme-note {
  font-size: 0.8125rem;
  color: var(--astryx-color-text-secondary, #555);
  line-height: 1.5;
}

.pg-theme-json {
  font-size: 0.6875rem;
  font-family: ui-monospace, monospace;
  overflow: auto;
  background: var(--astryx-color-surface-secondary, rgba(0, 0, 0, 0.03));
  padding: 0.5rem;
  border-radius: 0.375rem;
}

/* ———————— Divider ———————— */

.pg-divider {
  width: 5px;
  cursor: col-resize;
  flex-shrink: 0;
  background: transparent;
  transition: background 120ms;
  touch-action: none;
}

.pg-divider:hover,
.pg-divider--active {
  background: var(--astryx-color-accent-default, #6e56cf);
}

/* ———————— Right panel ———————— */

.pg-right {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: var(--astryx-color-background-muted, var(--color-background-muted, rgba(0, 0, 0, 0.02)));
}

.pg-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.375rem 0.75rem;
  border-block-end: 1px solid var(--astryx-color-border-secondary, rgba(0, 0, 0, 0.1));
  background: var(--astryx-color-surface-default, #fff);
}

.pg-toolbar-group {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.pg-icon-button {
  appearance: none;
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: var(--astryx-corner-radius-md, 0.375rem);
  cursor: pointer;
}

.pg-icon-button:hover {
  background: var(--astryx-color-surface-secondary, rgba(0, 0, 0, 0.05));
}

.pg-segmented {
  display: inline-flex;
  border: 1px solid var(--astryx-color-border-secondary, rgba(0, 0, 0, 0.12));
  border-radius: var(--astryx-corner-radius-md, 0.375rem);
  overflow: hidden;
}

.pg-segment {
  appearance: none;
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.5rem;
  cursor: pointer;
}

.pg-segment--active {
  background: var(--astryx-color-accent-default, #6e56cf);
  color: var(--astryx-color-accent-contrast, #fff);
}

.pg-chrome-button {
  appearance: none;
  border: 1px solid var(--astryx-color-border-secondary, rgba(0, 0, 0, 0.12));
  background: none;
  font: inherit;
  font-size: 0.75rem;
  color: inherit;
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.5rem;
  border-radius: var(--astryx-corner-radius-md, 0.375rem);
  cursor: pointer;
}

.pg-chrome-button:hover {
  background: var(--astryx-color-surface-secondary, rgba(0, 0, 0, 0.05));
}

.pg-status {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.75rem;
  color: var(--astryx-color-text-secondary, #555);
  padding-inline-end: 0.25rem;
}

.pg-status-dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: var(--astryx-color-text-tertiary, #999);
}

.pg-status--building .pg-status-dot {
  background: var(--astryx-color-info-default, #0077cc);
  animation: pg-pulse 1s ease-in-out infinite;
}

.pg-status--finished .pg-status-dot {
  background: var(--astryx-color-success-default, #1a7f37);
}

.pg-status--error .pg-status-dot {
  background: var(--astryx-color-error-default, #cc0000);
}

@keyframes pg-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

/* ———————— Menus ———————— */

.pg-menu-anchor {
  position: relative;
}

.pg-menu {
  position: absolute;
  inset-block-start: calc(100% + 4px);
  inset-inline-start: 0;
  z-index: 40;
  min-width: 11rem;
  background: var(--astryx-color-surface-default, #fff);
  border: 1px solid var(--astryx-color-border-secondary, rgba(0, 0, 0, 0.12));
  border-radius: var(--astryx-corner-radius-md, 0.375rem);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  padding: 0.25rem;
}

.pg-menu--right {
  inset-inline-start: auto;
  inset-inline-end: 0;
}

.pg-menu--scroll {
  max-height: 20rem;
  overflow-y: auto;
}

.pg-menu-item {
  appearance: none;
  border: 0;
  background: none;
  font: inherit;
  font-size: 0.8125rem;
  color: inherit;
  display: flex;
  align-items: center;
  gap: 0.375rem;
  width: 100%;
  text-align: start;
  padding: 0.375rem 0.5rem;
  border-radius: var(--astryx-corner-radius-sm, 0.25rem);
  cursor: pointer;
  white-space: nowrap;
}

.pg-menu-item:hover {
  background: var(--astryx-color-surface-secondary, rgba(0, 0, 0, 0.05));
}

.pg-menu-item--active {
  font-weight: 600;
  color: var(--astryx-color-accent-default, #6e56cf);
}

/* ———————— Error / notice ———————— */

.pg-error-banner {
  border-block-end: 1px solid var(--astryx-color-error-default, #cc0000);
  background: color-mix(in srgb, var(--astryx-color-error-default, #cc0000) 8%, transparent);
  max-height: 10rem;
  overflow: auto;
}

.pg-error-text {
  margin: 0;
  padding: 0.5rem 0.75rem;
  font-family: ui-monospace, monospace;
  font-size: 0.75rem;
  color: var(--astryx-color-error-default, #cc0000);
  white-space: pre-wrap;
}

/* ———————— Fullscreen ———————— */

.pg-shell--fullscreen .pg-right {
  background: var(--astryx-color-surface-default, #fff);
}
</style>
