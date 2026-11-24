<script setup lang="ts">
import './playground-shell.css'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { SButton, SDialog, SDropdown, SIcon, SPopover, useMediaQuery, useTheme } from '../src'
import type { StandardBrandPreset } from '../src/platform/theme-workspace'
import PlaygroundCodeEditor from './PlaygroundCodeEditor.vue'
import PlaygroundFrame from './PlaygroundFrame.vue'
import PlaygroundInstanceEditor from './PlaygroundInstanceEditor.vue'
import PlaygroundThemeEditor from './PlaygroundThemeEditor.vue'
import { defaultPlaygroundSource, playgroundTemplates } from './playground-content'
import { playgroundShareUrl, readPlaygroundLink } from './playground-sharing'
import { emptyPlaygroundTheme, playgroundThemeDownload } from './playground-theme'
import { isEnglish } from './locale'

type View = 'code' | 'theme'
type Viewport = 'desktop' | 'mobile'
type ThemeDraft = { tokens: Record<string, string>; overrides: Record<string, Record<string, string>> }
type Target = { start: number; end: number; name: string; rect: DOMRect | { x: number; y: number; width: number; height: number } } | null

const props = defineProps<{
  initialCode?: string
  initialPreset?: StandardBrandPreset
  initialMode?: 'light' | 'dark'
}>()

const initialLink: ReturnType<typeof readPlaygroundLink> = typeof window === 'undefined' ? {} : readPlaygroundLink()
const initialPreset = props.initialPreset ?? initialLink.preset ?? 'neutral'
const initialMode = props.initialMode ?? initialLink.mode ?? (document.documentElement.dataset.syTheme === 'dark' ? 'dark' : 'light')
const editorMode = useTheme().mode
const isMobile = useMediaQuery('(max-width: 768px)')
const homeUrl = isEnglish ? '/en/' : '/'
const initialUrl = typeof window === 'undefined' ? '' : window.location.href
const code = ref(props.initialCode || initialLink.source || defaultPlaygroundSource)
const initialCode = ref(code.value)
const view = ref<View>('code')
const mobileTab = ref<'preview' | 'editor' | 'theme'>('editor')
const mode = ref<'light' | 'dark'>(initialMode)
const viewport = ref<Viewport>('desktop')
const preset = ref<StandardBrandPreset>(initialPreset)
const themeSeed = ref<ThemeDraft | undefined>(initialLink.theme)
const themeDraft = ref<ThemeDraft>(initialLink.theme ?? emptyPlaygroundTheme())
const generation = ref(0)
const status = ref<'idle' | 'building' | 'ready' | 'error'>('building')
const errorMessage = ref('')
const copied = ref(false)
const targeting = ref(false)
const selectedTarget = ref<Target>(null)
const propertiesOpen = ref(false)
const fullscreen = ref(false)
const previewFrame = ref<{ clearSelection: () => void } | null>(null)
const codeEditor = ref<{ format?: () => Promise<void> } | null>(null)
const formatError = ref('')
const pendingTemplate = ref<string | null>(null)
const pendingPreset = ref<StandardBrandPreset | null>(null)
const shareOpen = ref(false)
const shareUrl = ref('')
const shareError = ref('')
const themeName = ref('custom-theme')
const themeEditorKey = ref(0)
const panelWidth = ref(440)
let resizeStartX = 0
let resizeStartWidth = 0
const templateOptions = playgroundTemplates.map(({ id, label }) => ({ id, label }))

watch(code, () => { status.value = 'building'; errorMessage.value = '' })

function formatCode() {
  formatError.value = ''
  void codeEditor.value?.format?.()
}

function onFormatError(message: string) {
  formatError.value = message
}

async function share() {
  if (!shareUrl.value) return
  try {
    await navigator.clipboard.writeText(shareUrl.value)
    copied.value = true
    shareError.value = ''
    window.setTimeout(() => { copied.value = false }, 1800)
  } catch {
    copied.value = false
    shareError.value = 'Could not copy the link. Check clipboard access and try again.'
  }
}

async function copyCurrentLink() {
  try {
    shareUrl.value = playgroundShareUrl(code.value, preset.value, mode.value, themeDraft.value)
    await navigator.clipboard.writeText(shareUrl.value)
    copied.value = true
    shareError.value = ''
    window.setTimeout(() => { copied.value = false }, 1800)
  } catch (error) {
    copied.value = false
    shareError.value = error instanceof Error ? error.message : 'Could not copy the link.'
  }
}

function reset() {
  code.value = initialCode.value
  preset.value = initialPreset
  themeSeed.value = initialLink.theme
  themeDraft.value = initialLink.theme ?? emptyPlaygroundTheme()
  themeEditorKey.value += 1
  mode.value = initialMode
  selectedTarget.value = null
  targeting.value = false
  view.value = 'code'
  mobileTab.value = 'editor'
  selectedTemplate.value = ''
  pendingTemplate.value = null
  pendingPreset.value = null
  generation.value += 1
}

function applyTheme(draft: ThemeDraft) {
  themeDraft.value = draft
}

function applyInstance(source: string) {
  code.value = source
  selectedTarget.value = null
  propertiesOpen.value = false
}

function dismissPreviewOverlay() {
  if (propertiesOpen.value) propertiesOpen.value = false
  else if (selectedTarget.value || targeting.value) {
    selectedTarget.value = null
    targeting.value = false
  } else if (fullscreen.value) fullscreen.value = false
}

const inspectorStyle = ref<Record<string, string>>({})
const targetBoxStyle = ref<Record<string, string>>({})
const targetBadgeStyle = ref<Record<string, string>>({})
watch(() => Boolean(selectedTarget.value), (selected, previous) => {
  if (previous && !selected) previewFrame.value?.clearSelection()
})
function positionTargetOverlay() {
  const target = selectedTarget.value
  if (!target) return
  const stage = document.querySelector<HTMLElement>('.playground-preview-stage')
  const frame = stage?.querySelector<HTMLIFrameElement>('iframe')
  if (!stage || !frame || !stage.clientWidth || !stage.clientHeight) return
  const stageRect = stage.getBoundingClientRect()
  const frameRect = frame.getBoundingClientRect()
  const targetRect = target.rect
  const targetLeft = frameRect.left - stageRect.left + targetRect.x
  const targetTop = frameRect.top - stageRect.top + targetRect.y
  const badgeTop = targetTop >= 40 ? targetTop - 36 : targetTop + targetRect.height + 6
  const badgeLeft = Math.max(8, Math.min(stage.clientWidth - 220, targetLeft))
  targetBoxStyle.value = {
    left: `${targetLeft}px`, top: `${targetTop}px`,
    width: `${targetRect.width}px`, height: `${targetRect.height}px`,
  }
  targetBadgeStyle.value = {
    left: `${badgeLeft}px`,
    top: `${Math.max(8, badgeTop)}px`,
  }
  inspectorStyle.value = {
    left: `${Math.max(8, Math.min(stage.clientWidth - 408, badgeLeft))}px`,
    top: `${Math.max(8, Math.min(stage.clientHeight - 376, badgeTop + 36))}px`,
  }
}

function selectTarget(target: Target) {
  selectedTarget.value = target
  propertiesOpen.value = false
  targeting.value = false
  if (target) void nextTick(positionTargetOverlay)
}

function refreshTargetRect(rect: NonNullable<Target>['rect']) {
  if (!selectedTarget.value) return
  selectedTarget.value = { ...selectedTarget.value, rect }
  void nextTick(positionTargetOverlay)
}

function loseTargetSelection() {
  selectedTarget.value = null
  propertiesOpen.value = false
}

watch([mobileTab, viewport, fullscreen, panelWidth], () => { void nextTick(positionTargetOverlay) })

function onWindowResize() { positionTargetOverlay() }
onMounted(() => window.addEventListener('resize', onWindowResize))
onUnmounted(() => window.removeEventListener('resize', onWindowResize))

function onPreviewReady() {
  status.value = 'ready'
  errorMessage.value = ''
}

function onPreviewRendered() {
  status.value = 'ready'
}

function onPreviewError(error: { message?: string }) {
  status.value = 'error'
  errorMessage.value = error.message || 'The preview could not be rendered.'
  selectedTarget.value = null
}

function rebuild() {
  generation.value += 1
  status.value = 'building'
  errorMessage.value = ''
}

function resizePanel(event: PointerEvent) {
  panelWidth.value = Math.min(760, Math.max(340, resizeStartWidth + event.clientX - resizeStartX))
  requestAnimationFrame(positionTargetOverlay)
}

function stopResize() {
  window.removeEventListener('pointermove', resizePanel)
  window.removeEventListener('pointerup', stopResize)
  window.removeEventListener('pointercancel', stopResize)
}

function startResize(event: PointerEvent) {
  if (window.matchMedia('(max-width: 768px)').matches) return
  resizeStartX = event.clientX
  resizeStartWidth = panelWidth.value
  window.addEventListener('pointermove', resizePanel)
  window.addEventListener('pointerup', stopResize)
  window.addEventListener('pointercancel', stopResize)
}

function keyboardResize(event: KeyboardEvent) {
  if (event.key === 'ArrowLeft') { event.preventDefault(); panelWidth.value = Math.max(340, panelWidth.value - (event.shiftKey ? 40 : 16)) }
  if (event.key === 'ArrowRight') { event.preventDefault(); panelWidth.value = Math.min(760, panelWidth.value + (event.shiftKey ? 40 : 16)) }
}

onUnmounted(stopResize)

const initialState = JSON.stringify({ code: code.value, preset: preset.value, mode: mode.value, theme: themeDraft.value })
let urlTimer: ReturnType<typeof setTimeout> | undefined
watch([code, preset, mode, themeDraft], () => {
  if (typeof window === 'undefined' || !initialUrl) return
  if (urlTimer) clearTimeout(urlTimer)
  const current = JSON.stringify({ code: code.value, preset: preset.value, mode: mode.value, theme: themeDraft.value })
  if (shareOpen.value) {
    try { shareUrl.value = playgroundShareUrl(code.value, preset.value, mode.value, themeDraft.value); shareError.value = '' }
    catch (error) { shareError.value = error instanceof Error ? error.message : String(error) }
  }
  urlTimer = setTimeout(() => {
    try {
      const nextUrl = current === initialState ? initialUrl : playgroundShareUrl(code.value, preset.value, mode.value, themeDraft.value)
      const parsed = new URL(nextUrl)
      window.history.replaceState(window.history.state, '', parsed.pathname + parsed.search + parsed.hash)
    } catch (error) {
      shareError.value = error instanceof Error ? error.message : String(error)
    }
  }, 400)
}, { deep: true })
onUnmounted(() => { if (urlTimer) clearTimeout(urlTimer) })

const themePresets: { value: StandardBrandPreset; label: string }[] = [
  { value: 'butter', label: 'Butter' }, { value: 'gothic', label: 'Gothic' }, { value: 'matcha', label: 'Matcha' },
  { value: 'neutral', label: 'Neutral' }, { value: 'stone', label: 'Stone' }, { value: 'y2k', label: 'Y2K' },
]

const themeIsDirty = computed(() => Boolean(themeDraft.value && (Object.keys(themeDraft.value.tokens).length || Object.keys(themeDraft.value.overrides).length)))

function choosePreset(value: StandardBrandPreset) {
  if (value === preset.value) return
  if (themeIsDirty.value) pendingPreset.value = value
  else applyPreset(value)
}

function applyPreset(value: StandardBrandPreset) {
  preset.value = value
  themeDraft.value = emptyPlaygroundTheme()
  themeSeed.value = undefined
  themeEditorKey.value += 1
}

function resetTheme() {
  themeDraft.value = emptyPlaygroundTheme()
  themeSeed.value = undefined
  themeEditorKey.value += 1
}

function confirmPreset() {
  if (pendingPreset.value) applyPreset(pendingPreset.value)
  pendingPreset.value = null
}

function chooseTemplate(id: string) {
  if (!id) return
  if (code.value !== initialCode.value) pendingTemplate.value = id
  else applyTemplate(id)
}

function applyTemplate(id: string) {
  const template = playgroundTemplates.find(item => item.id === id)
  if (template) code.value = template.source
  pendingTemplate.value = null
}

function confirmTemplate() {
  if (pendingTemplate.value) applyTemplate(pendingTemplate.value)
}

function cancelTemplate() {
  pendingTemplate.value = null
}

function openShare() {
  try { shareUrl.value = playgroundShareUrl(code.value, preset.value, mode.value, themeDraft.value); shareError.value = '' }
  catch (error) { shareUrl.value = ''; shareError.value = error instanceof Error ? error.message : String(error) }
  shareOpen.value = true
}

function selectPreset(id: string) {
  const found = themePresets.find(theme => theme.value === id)
  if (found) choosePreset(found.value)
}

function exportTheme() {
  const file = playgroundThemeDownload(themeName.value, preset.value, themeDraft.value)
  if (!file) return
  const anchor = document.createElement('a')
  anchor.href = file.href
  anchor.download = file.filename
  anchor.click()
}

function setThemeName(value: string) {
  themeName.value = value.replace(/[\s-]/g, '')
}
</script>

<template>
  <div class="playground-shell" data-playground-page @keydown.esc="dismissPreviewOverlay">
    <header class="playground-mobile-topbar">
      <a class="playground-brand" :href="homeUrl" aria-label="Syntrofic UI home"><span class="playground-logo" aria-hidden="true"></span></a>
      <div class="playground-mobile-tabs" role="tablist" aria-label="Playground panels">
        <button role="tab" :aria-selected="mobileTab === 'preview'" aria-label="Preview" title="Preview" @click="mobileTab = 'preview'"><SIcon name="desktop" /></button>
        <button role="tab" :aria-selected="mobileTab === 'editor'" aria-label="Code" title="Code" @click="mobileTab = 'editor'; view = 'code'"><SIcon name="template:code" /></button>
        <button role="tab" :aria-selected="mobileTab === 'theme'" aria-label="Theme" title="Theme" @click="mobileTab = 'theme'; view = 'theme'"><SIcon name="template:adjustments" /></button>
      </div>
      <button class="playground-share-button" @click="copyCurrentLink">{{ copied ? '✓ Copied' : 'Share' }}</button>
    </header>

    <section class="playground-workspace">
      <nav class="playground-side-rail" aria-label="Playground views">
        <a class="playground-rail-home" :href="homeUrl" aria-label="Syntrofic UI home"><span class="playground-logo" aria-hidden="true"></span></a>
        <button :class="{ active: view === 'code' }" :aria-pressed="view === 'code'" aria-label="Code editor" title="Code editor" @click="view = 'code'; mobileTab = 'editor'"><SIcon name="template:code" /></button>
        <button :class="{ active: view === 'theme' }" :aria-pressed="view === 'theme'" aria-label="Theme editor" title="Theme editor" @click="view = 'theme'; mobileTab = 'theme'"><SIcon name="template:adjustments" /></button>
      </nav>
      <aside class="playground-editor-panel" :style="{ '--editor-panel-width': panelWidth + 'px' }" :class="{ 'mobile-hidden': isMobile && mobileTab === 'preview', 'mobile-theme-view': isMobile && mobileTab === 'theme' }">
        <div class="playground-editor-toolbar">
          <h1>Playground</h1>
          <div class="playground-editor-actions">
            <button class="icon-button" title="Format code" aria-label="Format code" :disabled="view !== 'code'" @click="formatCode"><SIcon name="template:sparkles" /></button>
            <div class="playground-template-select">
              <SDropdown label="Themes" :items="themePresets.map(theme => ({ id: theme.value, label: theme.label }))" @action="selectPreset">
                <template #trigger><SButton label="Themes" size="md"><template #end><SIcon name="template:chevron-down" /></template></SButton></template>
              </SDropdown>
            </div>
            <div class="playground-template-select">
              <SDropdown label="Templates" :items="templateOptions" @action="chooseTemplate">
                <template #trigger><SButton label="Templates" size="md"><template #end><SIcon name="template:chevron-down" /></template></SButton></template>
              </SDropdown>
            </div>
          </div>
        </div>

        <div class="playground-editor-body">
          <div v-show="view === 'code'" class="playground-code-pane">
            <PlaygroundCodeEditor ref="codeEditor" v-model="code" :mode="editorMode" @format-error="onFormatError" />
            <p v-if="formatError" class="playground-format-error" role="alert">{{ formatError }}</p>
          </div>
          <div v-show="view === 'theme'" class="playground-theme-pane">
            <PlaygroundThemeEditor :key="themeEditorKey" :preset="preset" :mode="mode" :seed="themeSeed" @change="applyTheme" />
          </div>
        </div>
      </aside>

      <div class="playground-resize-rail" role="separator" tabindex="0" :aria-valuenow="panelWidth" aria-valuemin="340" aria-valuemax="760" aria-label="Resize editor panel" aria-orientation="vertical" @pointerdown.prevent="startResize" @keydown="keyboardResize"><span></span></div>

      <section class="playground-preview-panel" :class="{ 'mobile-hidden': isMobile && mobileTab !== 'preview', 'preview-fullscreen': fullscreen }" aria-label="Live preview">
        <header class="playground-preview-toolbar">
          <div class="playground-preview-leading">
            <button class="icon-button target-toggle" :class="{ active: targeting }" :aria-pressed="targeting" aria-label="Target element" title="Click to select an element" @click="targeting = !targeting"><span class="playground-target-icon" aria-hidden="true"></span></button>
            <span class="toolbar-divider"></span>
          </div>
          <div class="playground-preview-center">
            <button class="icon-button mode-toggle" :aria-label="mode === 'light' ? 'Switch to dark' : 'Switch to light'" @click="mode = mode === 'light' ? 'dark' : 'light'"><SIcon :name="mode === 'light' ? 'template:moon' : 'template:sun'" /></button>
            <div class="viewport-switch" role="group" aria-label="Viewport size">
              <button :class="{ active: viewport === 'desktop' }" aria-label="Desktop viewport" :aria-pressed="viewport === 'desktop'" @click="viewport = 'desktop'"><SIcon name="desktop" /></button>
              <button :class="{ active: viewport === 'mobile' }" aria-label="Phone viewport" :aria-pressed="viewport === 'mobile'" @click="viewport = 'mobile'"><SIcon name="mobile" /></button>
            </div>
            <button class="icon-button" aria-label="Fullscreen preview" title="Fullscreen preview" @click="fullscreen = true"><SIcon name="expand" /></button>
          </div>
          <div class="playground-preview-trailing">
            <span v-if="status !== 'idle'" class="preview-status" :class="'status-' + status"><i></i>{{ status === 'building' ? 'Building…' : status === 'error' ? 'Build error' : 'Build finished' }}</span>
            <button v-if="status === 'error'" class="icon-button" aria-label="Rebuild preview" title="Rebuild preview" @click="rebuild"><SIcon name="template:refresh" /></button>
            <SPopover v-model:open="shareOpen" :label="'Share template'" :width="360" @show="openShare">
              <template #trigger><button class="playground-export-button">Export <SIcon name="template:external-link" /></button></template>
              <div class="playground-share-content">
                <section class="share-group"><h3>Share Playground</h3><div class="share-url-row"><input :value="shareUrl" disabled aria-label="Share URL" /><button :aria-label="copied ? 'Copied' : 'Copy URL'" :title="copied ? 'Copied' : 'Copy URL'" @click="share"><SIcon :name="copied ? 'template:check' : 'template:copy'" /></button></div></section>
                <section class="share-group"><h3>Export Theme File</h3><div class="share-url-row"><input :value="themeName" aria-label="Theme name" placeholder="Enter theme name" @input="setThemeName(($event.target as HTMLInputElement).value)" /><button :disabled="!themeName.trim()" aria-label="Download theme" title="Download theme" @click="exportTheme"><SIcon name="download" /></button></div></section>
                <p v-if="shareError" class="share-error" role="alert">{{ shareError }}</p>
                <a :href="homeUrl + 'docs/theming/'">Learn about using themes</a>
              </div>
            </SPopover>
          </div>
        </header>
        <div class="playground-preview-stage" :class="['viewport-' + viewport, { 'targeting-on': targeting }]" @scroll="positionTargetOverlay">
          <div class="playground-preview-frame-card" :class="{ 'preview-full-bleed': isMobile && mobileTab === 'preview' }">
            <PlaygroundFrame ref="previewFrame" :source="code" :mode="mode" :viewport="isMobile ? 'mobile' : viewport" :generation="generation"
              :preset="preset" :theme="themeDraft" :targeting="targeting" @ready="onPreviewReady" @rendered="onPreviewRendered"
              @error="onPreviewError" @select="selectTarget" @selection-rect="refreshTargetRect" @selection-lost="loseTargetSelection" @escape="dismissPreviewOverlay" />
          </div>
          <div v-if="status === 'error'" class="playground-error-card" role="alert">
            <span class="error-symbol"><SIcon name="template:error" /></span><h2>Preview failed</h2><p>{{ errorMessage }}</p><button @click="rebuild">Rebuild preview</button>
          </div>
          <div v-if="selectedTarget" class="playground-target-selection" :style="targetBoxStyle" aria-hidden="true"></div>
          <div v-if="selectedTarget" class="playground-target-badge" :style="targetBadgeStyle">
            <span>{{ selectedTarget.name }}</span>
            <button aria-label="Properties" title="Properties" @click="propertiesOpen = !propertiesOpen"><SIcon name="template:adjustments" /></button>
            <button aria-label="Deselect" title="Deselect" @click="selectedTarget = null; propertiesOpen = false"><SIcon name="template:close" /></button>
          </div>
          <div v-if="selectedTarget && propertiesOpen" class="playground-inspector-anchor" :style="inspectorStyle">
            <PlaygroundInstanceEditor :source="code" :selected="selectedTarget" @apply="applyInstance" @close="propertiesOpen = false; selectedTarget = null; targeting = false" />
          </div>
          <button v-if="fullscreen" class="playground-fullscreen-exit" aria-label="Exit fullscreen" title="Exit fullscreen" @click="fullscreen = false"><SIcon name="template:close" /></button>
        </div>
      </section>
    </section>

    <SDialog :open="Boolean(pendingTemplate || pendingPreset)" :title="pendingTemplate ? 'Load template?' : 'Apply theme preset?'"
      :description="pendingTemplate ? 'Loading a template replaces the current code in the editor.' : 'Applying a new theme preset clears custom theme edits.'"
      @update:open="$event || (cancelTemplate(), pendingPreset = null)">
      <template #footer>
        <SButton label="Cancel" @click="cancelTemplate(); pendingPreset = null" />
        <SButton :label="pendingTemplate ? 'Load template' : 'Apply preset'" variant="primary" @click="pendingTemplate ? confirmTemplate() : confirmPreset()" />
      </template>
    </SDialog>

  </div>
</template>
