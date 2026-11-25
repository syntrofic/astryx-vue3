<script setup lang="ts">
// Adapted from Astryx v0.7.17 Sandbox catalog, © Meta Platforms, Inc. and affiliates (MIT).
import {computed, defineAsyncComponent, type Component} from 'vue';
import {LayerProvider} from '@syntrofic/core/Layer';
import {Theme} from '@syntrofic/core/theme';
import {ToastViewport} from '@syntrofic/core/Toast';
import {getPortedTemplate} from '../../data/portedTemplates';
import {isUnframedSandboxScene, sandboxTemplatePreviewId, usesSandboxPreviewShell} from '../../router';
import {motionLabLocalPage} from './motionLab/motionLabNavigation';
import {previewThemes, type PreviewMode, type PreviewThemeName} from './previewShellData';
import {sandboxMode, sandboxThemeName} from './sandboxPreferences';
import {getSandboxBlock} from './sandboxBlocks';
import SandboxBlockPreview from './SandboxBlockPreview.vue';

const props = defineProps<{docSlug?: string}>();
const navigationMenus = defineAsyncComponent(() => import('./NavigationMenus.vue'));
const themePalette = defineAsyncComponent(() => import('./ThemePalette.vue'));
const perfScenes = defineAsyncComponent(() => import('./PerfScenes.vue'));
const scrollEdgeTaps = defineAsyncComponent(() => import('./ScrollEdgeTaps.vue'));
const motionLab = defineAsyncComponent(() => import('./motionLab/MotionLabShell.vue'));
const previewShell = defineAsyncComponent(() => import('./SandboxPreviewShell.vue'));
const previewEmbed = defineAsyncComponent(() => import('./SandboxPreviewEmbed.vue'));
const catalogShell = defineAsyncComponent(() => import('./SandboxCatalogShell.vue'));
const directory = defineAsyncComponent(() => import('./SandboxDirectory.vue'));
const templateAudits = defineAsyncComponent(() => import('./SandboxTemplateAudits.vue'));
const labs: Readonly<Partial<Record<string, Component>>> = {
  'pages/alert-dialog-cases': defineAsyncComponent(() => import('./AlertDialogCases.vue')),
  'pages/animated-layout-perf': defineAsyncComponent(() => import('./AnimatedLayoutPerf.vue')),
  'pages/bottom-sheet-pull': defineAsyncComponent(() => import('./BottomSheetPull.vue')),
  'pages/chat-layout': defineAsyncComponent(() => import('./ChatLayoutCases.vue')),
  'pages/codeblock-perf': defineAsyncComponent(() => import('./CodeBlockPerf.vue')),
  'pages/color-studio': defineAsyncComponent(() => import('./ColorStudio.vue')),
  'pages/component-scores': defineAsyncComponent(() => import('./ComponentScores.vue')),
  'pages/dictation-lab': defineAsyncComponent(() => import('./DictationLab.vue')),
  'pages/diffviewer-perf': defineAsyncComponent(() => import('./DiffViewerPerf.vue')),
  'pages/doc-discover': defineAsyncComponent(() => import('./DocDiscover.vue')),
  'pages/doc-docs': defineAsyncComponent(() => import('./DocDocs.vue')),
  'pages/doc-home': defineAsyncComponent(() => import('./DocHome.vue')),
  'pages/doc-preview': defineAsyncComponent(() => import('./Foundations.vue')),
  'pages/documentation': defineAsyncComponent(() => import('./DocumentationDemo.vue')),
  'pages/example': defineAsyncComponent(() => import('./ComponentOverview.vue')),
  'pages/example-cards': defineAsyncComponent(() => import('./CardExamples.vue')),
  'pages/layout-dsl': defineAsyncComponent(() => import('./LayoutDsl.vue')),
  'pages/markdown-perf': defineAsyncComponent(() => import('./MarkdownPerf.vue')),
  'pages/list-reorder-cases': defineAsyncComponent(() => import('./ListReorderCases.vue')),
  'pages/menu-press-cases': defineAsyncComponent(() => import('./MenuPressCases.vue')),
  'pages/mega-menu': navigationMenus,
  'pages/media-mode': defineAsyncComponent(() => import('./MediaMode.vue')),
  'pages/mobile-prototypes': defineAsyncComponent(() => import('./MobilePrototypes.vue')),
  'pages/polymorphic-link': defineAsyncComponent(() => import('./LinkPatterns.vue')),
  'pages/minute-wheel-loop': defineAsyncComponent(() => import('./MinuteWheelLoop.vue')),
  'pages/mobile-type': defineAsyncComponent(() => import('./MobileType.vue')),
  'pages/mobile-spacing': defineAsyncComponent(() => import('./MobileSpacing.vue')),
  'pages/motion-examples': defineAsyncComponent(() => import('./MotionExamples.vue')),
  'pages/motion-lab': motionLab,
  'pages/navigation': defineAsyncComponent(() => import('./NavigationAlignment.vue')),
  'pages/palette-generator': defineAsyncComponent(() => import('./PaletteGenerator.vue')),
  'pages/perf-scenes': perfScenes,
  'pages/scroll-edge-taps': scrollEdgeTaps,
  'pages/shell-lab': defineAsyncComponent(() => import('./ShellLab.vue')),
  'pages/showcase-components': defineAsyncComponent(() => import('./ShowcaseComponents.vue')),
  'pages/showcase-header': defineAsyncComponent(() => import('./ShowcaseHeader.vue')),
  'pages/text-types': defineAsyncComponent(() => import('./TextTypes.vue')),
  'pages/theme-family': defineAsyncComponent(() => import('./ThemeFamilyArtifacts.vue')),
  'pages/textarea-counter': defineAsyncComponent(() => import('./TextAreaCounter.vue')),
  'pages/swipe-actions-cases': defineAsyncComponent(() => import('./SwipeActionsCases.vue')),
  'pages/topnav-menu': navigationMenus,
  'pages/table-overview': defineAsyncComponent(() => import('./TableOverview.vue')),
  'pages/table-lab': defineAsyncComponent(() => import('./TableLab.vue')),
  'pages/tap-targets': defineAsyncComponent(() => import('./TapTargets.vue')),
  'pages/butter-palette': themePalette,
  'pages/gothic-palette': themePalette,
  'pages/neutral-palette': themePalette,
  'pages/stone-palette': themePalette,
  'pages/y2k-palette': themePalette,
};
const route = computed(() => props.docSlug?.split('?', 1)[0]?.replace(/\/$/, '') ?? '');
const params = computed(() => new URLSearchParams(props.docSlug?.split('?', 2)[1]));
const caseId = computed(() => params.value.get('case') ?? undefined);
const rawPerf = computed(() => route.value === 'pages/perf-scenes');
const rawScrollEdge = computed(() => route.value === 'pages/scroll-edge-taps');
const unframed = computed(() => isUnframedSandboxScene(route.value));
const templateId = computed(() => sandboxTemplatePreviewId(route.value));
const template = computed(() => getPortedTemplate(templateId.value));
const block = computed(() => getSandboxBlock(templateId.value));
const usesPreview = computed(() => usesSandboxPreviewShell(route.value) || Boolean(template.value ?? block.value));
const isEmbedded = computed(() => params.value.get('embed') === '1');
const isMotionLab = computed(() => motionLabLocalPage(route.value) != null);
const perfSceneId = computed(() => params.value.get('scene') ?? undefined);
const labProps = computed(() => {
  if (isMotionLab.value) return {docSlug: route.value};
  const palette = /^pages\/(butter|gothic|neutral|stone|y2k)-palette$/.exec(route.value)?.[1];
  if (palette) return {themeName: palette};
  if (route.value === 'pages/mega-menu') return {variant: 'mega-menu'};
  if (route.value === 'pages/topnav-menu') return {variant: 'topnav-menu'};
  if (route.value === 'pages/shell-lab' || route.value === 'pages/mobile-prototypes') {
    return {query: props.docSlug?.split('?', 2)[1]};
  }
  return caseId.value ? {caseId: caseId.value} : {};
});
const lab = computed(() => isMotionLab.value ? motionLab : labs[route.value]);
const previewView = computed(() => template.value?.component ?? block.value?.view ?? lab.value);
const theme = computed(() => previewThemes.find(entry => entry.name === sandboxThemeName.value)!.theme);

function setTheme(name: PreviewThemeName) { sandboxThemeName.value = name; }
function setMode(mode: PreviewMode) { sandboxMode.value = mode; }
</script>

<template>
  <component :is="previewShell" v-if="usesPreview && docSlug && !isEmbedded" :doc-slug="docSlug" :inline="!!block">
    <SandboxBlockPreview v-if="block" :key="route" :is-showcase="block.isShowcase" :aspect-ratio="block.aspectRatio" :scale="block.scale">
      <component :is="block.view" />
    </SandboxBlockPreview>
  </component>
  <component :is="previewEmbed" v-else-if="usesPreview && isEmbedded && previewView" :settings="params">
    <SandboxBlockPreview v-if="block" :key="route" :is-showcase="block.isShowcase" :aspect-ratio="block.aspectRatio" :scale="block.scale">
      <component :is="previewView" />
    </SandboxBlockPreview>
    <component :is="previewView" v-else :key="route" v-bind="templateId ? {} : labProps" />
  </component>
  <Theme v-else :theme="theme" :mode="sandboxMode">
    <LayerProvider>
      <ToastViewport>
        <component :is="perfScenes" v-if="rawPerf" :key="docSlug" :scene-id="perfSceneId" />
        <component :is="scrollEdgeTaps" v-else-if="rawScrollEdge" :key="docSlug" :case-id="caseId" />
        <component :is="lab" v-else-if="unframed && lab" :key="route === 'pages/mobile-prototypes' ? route : docSlug" v-bind="labProps" />
        <component :is="catalogShell" v-else :route="route" :theme-name="sandboxThemeName" :mode="sandboxMode"
          @theme-change="setTheme" @mode-change="setMode">
          <component :is="lab" v-if="lab" :key="isMotionLab ? 'pages/motion-lab' : docSlug" v-bind="labProps" />
          <component :is="templateAudits" v-else-if="route === 'templates'" />
          <component :is="directory" v-else :route="route" />
        </component>
      </ToastViewport>
    </LayerProvider>
  </Theme>
</template>
