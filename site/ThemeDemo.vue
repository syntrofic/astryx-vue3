<script setup lang="ts">
// Theme explorer adapted from the pinned Astryx /themes route (00c318190dc79442e184382e1283dbad9561369d).
// Palette fixtures use Syntrofic's corresponding built-in Astryx presets.
import { computed, onMounted, onUnmounted, ref, useTemplateRef } from 'vue'
import { SBrandTheme, SButton, SCard, SHeading, SPopover, SSelect, SSelectableCard, SText, useTheme } from '../src'
import type { BrandMode, BrandTheme, StandardBrandPreset } from '../src/platform/theme-workspace'
import { createStandardBrandTheme, standardBrandNames } from '../src/platform/theme-workspace'
import StoreShowcaseTemplateDemo from './StoreShowcaseTemplateDemo.vue'
import { copyText } from './clipboard'
import { isEnglish, siteText as t } from './locale'

const themeOrder: StandardBrandPreset[] = ['neutral', 'stone', 'gothic', 'matcha', 'y2k', 'butter']
const themes = themeOrder.map((slug) => ({
  slug,
  label: standardBrandNames[slug],
  theme: createStandardBrandTheme(slug),
}))
const themeOptions = themes.map(({ slug, label }) => ({ value: slug, label }))
const selected = ref<StandardBrandPreset>('neutral')
const { mode: siteMode } = useTheme()
const localMode = ref<BrandMode>()
const mode = computed(() => localMode.value ?? siteMode.value)
const selectedTheme = computed<BrandTheme>(() => themes.find(item => item.slug === selected.value)!.theme)
const modeLabel = computed(() => mode.value === 'light' ? t('切换到深色预览', 'Switch preview to dark mode') : t('切换到浅色预览', 'Switch preview to light mode'))
const copied = ref(false)
const usePopoverOpen = ref(false)
const mobileUsePopoverOpen = ref(false)
const command = computed(() => `pnpm exec syntrofic theme add ${selected.value}`)
const playgroundUrl = computed(() => `${isEnglish ? '/en' : ''}/playground/?template=theme-showcase&theme=${encodeURIComponent(selected.value)}`)
const title = t('主题', 'Themes')
const description = t('Astryx 内置了默认主题。你可以复制这里的任意主题到自己的主题文件中。', 'Astryx comes with a default theme built in. To make it your own, copy any theme you see here into a theme file you own.')
const themeDocs = (isEnglish ? '/en' : '') + '/docs/theming/'
const picker = useTemplateRef<HTMLElement>('picker')
const pickerPassed = ref(false)
let pickerObserver: IntersectionObserver | undefined
function syncThemeFromUrl() {
  const slug = new URL(window.location.href).searchParams.get('theme')
  selected.value = themes.some(item => item.slug === slug) ? slug as StandardBrandPreset : 'neutral'
}
onMounted(() => {
  syncThemeFromUrl()
  window.addEventListener('popstate', syncThemeFromUrl)
  if (picker.value && typeof IntersectionObserver === 'function') {
    pickerObserver = new IntersectionObserver(([entry]) => {
      pickerPassed.value = !entry.isIntersecting && entry.boundingClientRect.bottom <= (entry.rootBounds?.top ?? 0)
    }, { rootMargin: '-48px 0px 0px' })
    pickerObserver.observe(picker.value)
  }
})
onUnmounted(() => {
  window.removeEventListener('popstate', syncThemeFromUrl)
  pickerObserver?.disconnect()
})
function selectTheme(value: unknown) {
  const slug = themes.find(item => item.slug === value)?.slug
  if (!slug || slug === selected.value) return
  selected.value = slug
  copied.value = false
  const url = new URL(window.location.href)
  if (slug === 'neutral') url.searchParams.delete('theme')
  else url.searchParams.set('theme', slug)
  const next = url.pathname + url.search + url.hash
  if (next !== window.location.pathname + window.location.search + window.location.hash) {
    window.history.replaceState(window.history.state, '', next)
  }
}
function toggleMode() {
  localMode.value = mode.value === 'light' ? 'dark' : 'light'
}
let copyReset: number | undefined
onUnmounted(() => window.clearTimeout(copyReset))
async function copyCommand() {
  const current = command.value
  const result = await copyText(current)
  if (current !== command.value) return
  copied.value = result
  window.clearTimeout(copyReset)
  if (result) copyReset = window.setTimeout(() => { copied.value = false }, 1800)
}
</script>

<template>
  <div class="theme-explorer">
    <aside class="theme-sidebar" :aria-label="t('主题选择', 'Theme picker')">
      <SCard padding="md" class="theme-sidebar-card">
        <div class="theme-sidebar-content">
          <div class="theme-heading">
            <div class="theme-title-row"><SHeading :level="1" type="display-3">{{ title }}</SHeading>
              <SButton variant="ghost" size="lg" :label="modeLabel" :tooltip="modeLabel" :icon="mode === 'light' ? 'moon' : 'sun'" icon-only @click="toggleMode" />
            </div>
            <SText type="body" color="secondary">{{ description }}</SText>
            <a class="theme-doc-link" :href="themeDocs">{{ t('了解主题如何工作', 'Learn how theming works') }}</a>
          </div>
          <div class="theme-list" role="group" :aria-label="t('内置主题', 'Built-in themes')">
            <SSelectableCard v-for="item in themes" :key="item.slug" class="theme-choice" :model-value="selected === item.slug"
              :padding="0" variant="transparent" :label="t('预览 ' + item.label, 'Preview ' + item.label + ' theme')"
              @update:model-value="selectTheme(item.slug)">
              <SBrandTheme :theme="item.theme" mode="light" class="theme-swatch">
                <SText class="theme-swatch-name" type="display-3" weight="bold" color="primary">{{ item.label }}</SText>
              </SBrandTheme>
            </SSelectableCard>
          </div>
          <div class="theme-actions">
            <SPopover v-model:open="usePopoverOpen" :label="t('使用此主题', 'Use this theme')" :width="300">
              <template #trigger><SButton variant="primary" size="lg" width="fill" :label="t('使用此主题', 'Use this theme')" /></template>
              <div class="theme-use-content">
                <SText type="body">{{ t('在项目终端运行此命令，将主题添加为可编辑的主题文件。', 'Run this in a terminal in your project to add this theme as an editable theme file.') }}</SText>
                <div class="theme-command"><code>{{ command }}</code><SButton variant="secondary" size="sm" :label="copied ? t('已复制', 'Copied') : t('复制命令', 'Copy command')" @click="copyCommand" /></div>
              </div>
            </SPopover>
            <SButton variant="secondary" size="lg" width="fill" :label="t('在 Playground 中试用', 'Try in Playground')" :href="playgroundUrl" />
          </div>
        </div>
      </SCard>
    </aside>

    <div class="theme-main">
      <div class="theme-mobile-heading">
        <div class="theme-title-row"><SHeading :level="1" type="display-2">{{ title }}</SHeading>
          <SButton variant="ghost" size="lg" :label="modeLabel" :tooltip="modeLabel" :icon="mode === 'light' ? 'moon' : 'sun'" icon-only @click="toggleMode" />
        </div>
        <SText type="body" color="secondary">{{ description }}</SText>
        <a class="theme-doc-link" :href="themeDocs">{{ t('了解主题如何工作', 'Learn how theming works') }}</a>
        <SPopover v-model:open="mobileUsePopoverOpen" :label="t('使用此主题', 'Use this theme')" :width="300">
          <template #trigger><SButton variant="primary" size="lg" width="fill" :label="t('使用此主题', 'Use this theme')" /></template>
          <div class="theme-use-content">
            <SText type="body">{{ t('在项目终端运行此命令，将主题添加为可编辑的主题文件。', 'Run this in a terminal in your project to add this theme as an editable theme file.') }}</SText>
            <div class="theme-command"><code>{{ command }}</code><SButton variant="secondary" size="sm" :label="copied ? t('已复制', 'Copied') : t('复制命令', 'Copy command')" @click="copyCommand" /></div>
          </div>
        </SPopover>
        <SButton variant="secondary" size="lg" width="fill" :label="t('在 Playground 中试用', 'Try in Playground')" :href="playgroundUrl" />
      </div>
      <div ref="picker" class="theme-mobile-picker" role="group" :aria-label="t('选择主题', 'Choose a theme')">
        <SSelectableCard v-for="item in themes" :key="item.slug" class="theme-choice" :model-value="selected === item.slug"
          :padding="0" variant="transparent" :label="t('预览 ' + item.label, 'Preview ' + item.label + ' theme')"
          @update:model-value="selectTheme(item.slug)">
          <SBrandTheme :theme="item.theme" mode="light" class="theme-swatch">
            <SText class="theme-swatch-name" type="display-3" weight="bold" color="primary">{{ item.label }}</SText>
          </SBrandTheme>
        </SSelectableCard>
      </div>
      <div v-if="pickerPassed" class="theme-mobile-bar">
        <SSelect :model-value="selected" :label="t('主题', 'Theme')" hide-label :options="themeOptions" size="sm" side="top" @update:model-value="selectTheme" />
        <SButton variant="ghost" size="sm" :label="modeLabel" :icon="mode === 'light' ? 'moon' : 'sun'" icon-only @click="toggleMode" />
      </div>
      <StoreShowcaseTemplateDemo :theme="selectedTheme" :mode="mode" class="theme-preview-surface" />
    </div>
  </div>
</template>

<style scoped>
.theme-explorer { display: grid; grid-template-columns: 260px minmax(0, 1fr); align-items: start; gap: var(--sy-astryx-spacing-6, 24px); }
.theme-sidebar { position: sticky; top: calc(var(--header, 4rem) + 1rem); max-height: calc(100dvh - var(--header, 4rem) - 2rem); overflow: auto; scrollbar-width: thin; }
.theme-sidebar-card { padding: 16px; }
.theme-sidebar-content, .theme-heading, .theme-actions { display: grid; align-content: start; gap: var(--sy-astryx-spacing-3, 12px); }
.theme-heading :deep(h1), .theme-mobile-heading :deep(h1) { margin: 0; }
.theme-title-row { display: flex; min-width: 0; align-items: center; justify-content: space-between; gap: 8px; }
.theme-title-row :deep(h1) { margin: 0; }
.theme-doc-link { display: inline-flex; align-items: center; gap: 5px; width: fit-content; color: var(--sy-link-text); font-size: .82rem; text-decoration: underline; text-underline-offset: 3px; }
.theme-list { display: grid; gap: 8px; padding-top: 16px; border-top: 1px solid var(--sy-border); }
.theme-choice { min-width: 0; width: 100%; border-radius: 12px; }
.theme-swatch {
  display: flex;
  height: 120px;
  min-height: 120px;
  align-items: center;
  justify-content: center;
  padding: 16px;
  overflow: hidden;
  border-radius: 12px;
  background-color: var(--sy-surface);
  background-image:
    radial-gradient(circle at 0 0, color-mix(in srgb, var(--sy-accent) 65%, transparent), transparent 60%),
    radial-gradient(circle at 100% 0, color-mix(in srgb, var(--sy-astryx-color-background-orange) 70%, transparent), transparent 60%),
    radial-gradient(circle at 0 100%, color-mix(in srgb, var(--sy-astryx-color-background-green) 70%, transparent), transparent 60%),
    radial-gradient(circle at 100% 100%, color-mix(in srgb, var(--sy-astryx-color-background-blue) 70%, transparent), transparent 60%),
    radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--sy-accent-soft) 50%, transparent), transparent 70%);
  background-position: center;
  background-size: cover;
}
.theme-swatch .theme-swatch-name { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 24px; line-height: 1.2; }
.theme-actions { padding-top: 12px; border-top: 1px solid var(--sy-border); }
.theme-use-content { display: grid; gap: var(--sy-astryx-spacing-3, 12px); }
.theme-command { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px; border-radius: var(--sy-astryx-radius-element); background: var(--sy-astryx-color-background-muted); }
.theme-command code { min-width: 0; overflow-wrap: anywhere; font: .76rem/1.45 var(--sy-astryx-font-family-code); }
.theme-main { min-width: 0; display: grid; gap: 16px; }
.theme-mobile-heading, .theme-mobile-picker, .theme-mobile-bar { display: none; }
.theme-mobile-bar { align-items: center; gap: 8px; }
.theme-mobile-bar :deep(.sy-field), .theme-mobile-bar :deep(.sy-select) { min-width: 0; flex: 1; }
.theme-preview-surface { min-width: 0; overflow: hidden; border: 1px solid var(--sy-border); border-radius: var(--sy-astryx-radius-container, 12px); box-shadow: var(--sy-astryx-shadow-low); }
@media (max-width: 900px) {
  .theme-explorer { grid-template-columns: minmax(0, 1fr); }
  .theme-sidebar { display: none; }
  .theme-mobile-heading { display: grid; justify-items: center; gap: 8px; text-align: center; }
  .theme-mobile-heading .theme-title-row { width: 100%; justify-content: center; }
  .theme-mobile-heading .theme-doc-link { justify-self: center; }
  .theme-mobile-picker { display: flex; gap: 8px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 2px 2px 10px; scrollbar-width: thin; }
  .theme-mobile-picker .theme-choice { flex: 0 0 140px; scroll-snap-align: start; }
  .theme-mobile-picker .theme-swatch { min-height: 120px; padding: 16px; }
  .theme-mobile-picker .theme-swatch-name { font-size: 20px; }
  .theme-mobile-bar { position: fixed; inset: auto 16px max(16px, env(safe-area-inset-bottom)); z-index: 3; display: flex; width: min(calc(100% - 32px), 420px); margin-inline: auto; padding: 6px 8px; border: 1px solid var(--sy-border); border-radius: 999px; background: color-mix(in srgb, var(--sy-surface) 94%, transparent); box-shadow: var(--sy-astryx-shadow-high); backdrop-filter: blur(10px); }
  .theme-mobile-bar :deep(.sy-field) { margin: 0; }
}
</style>
