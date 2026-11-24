<script setup lang="ts">
// Adapted from Astryx's Playground theme editor. Copyright (c) Meta Platforms, Inc. MIT.
import { computed, ref, watch } from 'vue'
import { SButton, SInput, SNumberField, SSelect } from '../src'
import type { BrandMode, StandardBrandPreset } from '../src'
import { brandRuleTargets } from '../src/platform/brand-rules'
import rawPresets from '../src/styles/astryx/presets.json'
import data from './playground-theme-data.json'
import { emptyPlaygroundTheme, playgroundCssValue, playgroundToken, type PlaygroundThemeEdits } from './playground-theme'
import { siteText as t } from './locale'

const props = defineProps<{ mode: BrandMode; preset: StandardBrandPreset; seed?: PlaygroundThemeEdits }>()
const emit = defineEmits<{ change: [theme: PlaygroundThemeEdits] }>()
type Panel = 'base' | 'components' | 'advanced'
const panel = ref<Panel>('base')
const tabs: { id: Panel; label: string }[] = [
  { id: 'base', label: t('基础样式', 'Base Styles') },
  { id: 'components', label: t('组件', 'Components') },
  { id: 'advanced', label: t('高级', 'Advanced') },
]
function navigateTabs(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const current = tabs.findIndex(tab => tab.id === panel.value)
  const index = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1
    : event.key === 'ArrowRight' ? (current + 1) % tabs.length
      : event.key === 'ArrowLeft' ? (current + tabs.length - 1) % tabs.length : -1
  if (index < 0) return
  event.preventDefault()
  panel.value = tabs[index].id
  document.getElementById('theme-editor-tab-' + panel.value)?.focus()
}
const edits = ref<PlaygroundThemeEdits>(emptyPlaygroundTheme())
const defaults = computed(() => rawPresets.presets[props.preset]?.tokens as Record<string, string> ?? {})
const query = ref('')
const chosenScale = ref('')
const componentTarget = ref('button')
const componentProperty = ref('border-radius')
const componentValue = ref('')
const groupTitles: Record<string, string> = {
  color: t('颜色', 'Colors'), spacing: t('间距', 'Spacing'), radius: t('圆角', 'Radius'),
  typography: t('排版', 'Typography'), size: t('尺寸', 'Size'), shadow: t('阴影', 'Elevation'),
  duration: t('时长', 'Duration'), ease: t('缓动', 'Easing'),
}
const rawGroups = computed(() => {
  const entries: Record<string, string[]> = {}
  for (const name of new Set([...Object.keys(defaults.value), ...Object.keys(edits.value.tokens)])) {
    const slug = name.replace(/^--sy-astryx-/, '')
    if (slug.startsWith('_') || !slug.toLowerCase().includes(query.value.trim().toLowerCase())) continue
    const group = /^(font|text)-/.test(slug) ? 'typography' : slug.split('-')[0]
    if (groupTitles[group]) (entries[group] ??= []).push(name)
  }
  return Object.keys(groupTitles).filter(group => entries[group]?.length).map(group => ({ group, names: entries[group] }))
})
const targets = Object.entries(brandRuleTargets).map(([value]) => ({ value, label: label(value) }))
const fields = computed(() => {
  const target = brandRuleTargets[componentTarget.value as keyof typeof brandRuleTargets]
  return Object.keys(target?.properties ?? {}).map(value => ({ value, label: value }))
})
watch(componentTarget, () => { componentProperty.value = fields.value[0]?.value ?? '' })
watch(() => props.seed, seed => {
  const next = seed ?? emptyPlaygroundTheme()
  if (JSON.stringify(next) === JSON.stringify(edits.value)) return
  edits.value = { tokens: { ...next.tokens }, overrides: Object.fromEntries(Object.entries(next.overrides).map(([key, value]) => [key, { ...value }])) }
  chosenScale.value = ''
}, { immediate: true })
watch(edits, value => emit('change', value), { immediate: true })

function label(name: string) {
  return name.replace(/^--(?:sy-astryx-)?/, '').replace(/-/g, ' ').replace(/\b[a-z]/g, letter => letter.toUpperCase())
}
function value(name: string) {
  const key = playgroundToken(name)
  return edits.value.tokens[key] ?? defaults.value[key] ?? ''
}
function changeTokens(next: Record<string, string>) {
  const tokens = { ...edits.value.tokens }
  for (const [name, value] of Object.entries(next)) {
    const key = playgroundToken(name)
    if (value.trim()) tokens[key] = playgroundCssValue(value.trim())
    else delete tokens[key]
  }
  edits.value = { ...edits.value, tokens }
}
function setToken(name: string, input: unknown) {
  if (typeof input === 'string') changeTokens({ [name]: input })
}
function setOverride(target: string, property: string, input: string) {
  const overrides = { ...edits.value.overrides }
  const row = { ...overrides[target] }
  if (input.trim()) row[property] = playgroundCssValue(input.trim())
  else delete row[property]
  if (Object.keys(row).length) overrides[target] = row
  else delete overrides[target]
  edits.value = { ...edits.value, overrides }
}
const componentLocations: Record<string, string> = {
  field: 'field', 'segmented-control': 'segmented-control', 'dropdown-menu': 'dropdown-menu',
  section: 'section', hovercard: 'hover-card', 'chat-composer': 'chat-composer',
}
function componentKey(group: string) { return componentLocations[group] ?? group }
function componentField(name: string) { return name.endsWith('-radius') ? 'border-radius' : 'padding' }
function setComponentValue(group: string, name: string, input: unknown) {
  if (typeof input === 'string') setOverride(componentKey(group), componentField(name), input)
}
function modeValues(input: string) {
  if (!input.startsWith('light-dark(') || !input.endsWith(')')) return [input, input]
  let depth = 0
  const body = input.slice(11, -1)
  for (let index = 0; index < body.length; index++) {
    if (body[index] === '(') depth++
    if (body[index] === ')') depth--
    if (body[index] === ',' && depth === 0) return [body.slice(0, index).trim(), body.slice(index + 1).trim()]
  }
  return [input, input]
}
function swatch(name: string) {
  return modeValues(value(name))[props.mode === 'dark' ? 1 : 0] || 'transparent'
}
function swatchHex(name: string) {
  const color = swatch(name)
  return /^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(color) ? color.slice(0, 7)
    : /^#[\da-f]{3}$/i.test(color) ? '#' + [...color.slice(1)].map(ch => ch + ch).join('') : '#000000'
}
function changeColor(name: string, input: string) {
  const previous = modeValues(value(name))
  previous[props.mode === 'dark' ? 1 : 0] = input
  const [light, dark] = previous
  changeTokens({ [name]: light && dark && light !== dark ? `light-dark(${light}, ${dark})` : input })
}
function currentNumber(name: string, fallback: number) {
  const current = value(name)
  const simple = /^(\d+(?:\.\d+)?)(px|rem|ms)?$/.exec(current)
  return simple ? Number(simple[1]) * (simple[2] === 'rem' ? 16 : 1) : fallback
}
const typeBase = computed(() => currentNumber('--font-size-base', 14))
const typeRatio = ref(1.2)
const motion = ref(1)
const typeSteps = ['4xs', '3xs', '2xs', 'xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl']
const typeScale = (base: number, ratio: number) => Object.fromEntries(typeSteps.map((step, index) =>
  ['--font-size-' + step, Math.round(base * ratio ** (index - 5)) + 'px']))
const spacingScale = (base: number) => Object.fromEntries([0, .5, 1, 1.5, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(step =>
  ['--spacing-' + String(step).replace('.', '-'), base * step + 'px']))
const radiusScale = (base: number) => ({
  '--radius-inner': base + 'px', '--radius-element': base * 2 + 'px',
  '--radius-container': base * 3 + 'px', '--radius-page': base * 7 + 'px',
  '--sy-radius-sm': base * 2 + 'px', '--sy-radius-md': base * 3 + 'px', '--sy-radius-lg': base * 7 + 'px',
})
const sizeScale = (base: number, step = 4) => ({
  '--size-element-sm': Math.max(0, base - step) + 'px', '--size-element-md': base + 'px', '--size-element-lg': base + step + 'px',
})
const durationDefaults = { 'fast-min': 130, fast: 175, 'fast-max': 230, 'medium-min': 310, medium: 410,
  'medium-max': 550, 'slow-min': 730, slow: 975, 'slow-max': 1300 }

function chooseScale(key: keyof typeof data.presets) {
  const preset = data.presets[key]
  chosenScale.value = key
  typeRatio.value = preset.typeRatio
  changeTokens({ ...typeScale(preset.typeBase, preset.typeRatio), ...radiusScale(preset.radius),
    ...spacingScale(preset.spacing), ...sizeScale(preset.sizeMd, preset.spacing) })
}
const scaleChoices = computed(() => [
  { id: 'type', label: t('字号', 'Type Size'), current: typeBase.value, options: [12, 14, 16, 18], min: 8, max: 32, step: 1 },
  { id: 'radius', label: t('圆角', 'Corner Radius'), current: currentNumber('--radius-inner', 4), options: [0, 4, 8, 12], min: 0, max: 32, step: 1 },
  { id: 'spacing', label: t('间距', 'Spacing'), current: currentNumber('--spacing-1', 4), options: [2, 4, 6, 8], min: 1, max: 24, step: 1 },
  { id: 'size', label: t('尺寸', 'Control Size'), current: currentNumber('--size-element-md', 32), options: [24, 32, 40, 48], min: 16, max: 80, step: 1 },
  { id: 'duration', label: t('动效速度', 'Motion Speed'), current: motion.value, options: [.5, 1, 1.5, 2], min: .2, max: 4, step: .1 },
])
function setScale(id: string, next: unknown) {
  if (typeof next !== 'number' || !Number.isFinite(next)) return
  chosenScale.value = ''
  if (id === 'type') changeTokens(typeScale(next, typeRatio.value))
  if (id === 'radius') changeTokens(radiusScale(next))
  if (id === 'spacing') changeTokens(spacingScale(next))
  if (id === 'size') changeTokens(sizeScale(next))
  if (id === 'duration') {
    motion.value = next
    changeTokens(Object.fromEntries(Object.entries(durationDefaults).map(([name, duration]) => ['--duration-' + name, Math.round(duration / next) + 'ms'])))
  }
}
function setRatio(input: unknown) {
  const ratio = Number(input)
  if (!Number.isFinite(ratio) || ratio <= 1) return
  typeRatio.value = ratio
  setScale('type', typeBase.value)
}
function addOverride() {
  if (!componentProperty.value || !componentValue.value.trim()) return
  setOverride(componentTarget.value, componentProperty.value, componentValue.value)
  componentValue.value = ''
}
</script>

<template>
  <div class="theme-editor">
    <div class="theme-editor-tabs" role="tablist" :aria-label="t('主题设置', 'Theme settings')" @keydown="navigateTabs">
      <button v-for="tab in tabs" :key="tab.id" :id="'theme-editor-tab-' + tab.id" type="button" role="tab"
        :aria-selected="panel === tab.id" :tabindex="panel === tab.id ? 0 : -1" :aria-controls="'theme-editor-panel-' + tab.id" @click="panel = tab.id">{{ tab.label }}</button>
    </div>
    <div v-if="panel === 'base'" id="theme-editor-panel-base" class="theme-editor-body" role="tabpanel" aria-labelledby="theme-editor-tab-base">
      <section><h3>{{ t('预设', 'Presets') }}</h3>
        <div class="theme-editor-presets">
          <button v-for="(preset, presetKey) in data.presets" :key="presetKey" type="button"
            :aria-pressed="chosenScale === presetKey" @click="chooseScale(presetKey)">
            <span class="theme-preset-sample" :style="{ '--sample-spacing': preset.spacing + 'px', '--sample-radius': preset.radius + 'px' }">
              <i /><i /><i />
            </span>{{ label(presetKey) }}
          </button>
        </div>
      </section>
      <section><h3>{{ t('排版', 'Typography') }}</h3>
        <div class="theme-editor-fields">
          <SSelect v-for="kind in ['heading','body','code']" :key="kind" :label="label(kind) + ' Font'" size="sm"
            :options="data.fonts" :model-value="value('--font-family-' + kind)" @update:model-value="setToken('--font-family-' + kind, $event)" />
          <SSelect label="Type Scale" size="sm" :options="data.ratios.map(option => ({ ...option, value: String(option.value) }))"
            :model-value="String(typeRatio)" @update:model-value="setRatio" />
        </div>
        <div v-for="scale in scaleChoices" :key="scale.id" class="theme-editor-scale">
          <span>{{ scale.label }}</span>
          <div class="theme-editor-scale-controls">
            <div class="theme-editor-segments" role="group" :aria-label="scale.label">
              <button v-for="option in scale.options" :key="option" type="button" :aria-pressed="scale.current === option"
                @click="setScale(scale.id, option)">{{ option }}{{ scale.id === 'duration' ? '×' : '' }}</button>
            </div>
            <SNumberField :label="scale.label" hide-label size="sm" :model-value="scale.current"
              :min="scale.min" :max="scale.max" :step="scale.step" @update:model-value="setScale(scale.id, $event)" />
          </div>
        </div>
      </section>
      <section><h3>{{ t('颜色', 'Colors') }}</h3>
        <details v-for="(names, category) in data.colors" :key="category" :open="category === 'Core Semantic'">
          <summary>{{ category }}</summary>
          <div class="theme-editor-colors">
            <label v-for="name in names" :key="name" class="theme-editor-color">
              <span :style="{ background: swatch(name) }"><input type="color" :value="swatchHex(name)" @input="changeColor(name, ($event.target as HTMLInputElement).value)"></span>
              {{ label(name.replace('--color-', '')) }}
            </label>
          </div>
        </details>
      </section>
    </div>
    <div v-else-if="panel === 'components'" id="theme-editor-panel-components" class="theme-editor-body" role="tabpanel" aria-labelledby="theme-editor-tab-components">
      <section v-for="(group, key) in data.components" :key="key">
        <h3>{{ group.label }}</h3>
        <div v-for="entry in group.vars" :key="entry.name" class="theme-editor-property">
          <span><code>{{ entry.name }}</code><small>{{ entry.description }}</small></span>
          <SSelect :label="entry.description" hide-label size="sm"
            :model-value="edits.overrides[componentKey(key)]?.[componentField(entry.name)] ?? playgroundCssValue(entry.default)"
            :options="entry.options.map(option => ({ value: playgroundCssValue(option.value), label: option.label }))"
            @update:model-value="setComponentValue(key, entry.name, $event)" />
        </div>
      </section>
      <section>
        <h3>{{ t('自定义覆盖', 'Custom overrides') }}</h3>
        <div class="theme-editor-fields">
          <SSelect v-model="componentTarget" label="Component" size="sm" :options="targets" />
          <SSelect v-model="componentProperty" label="Property" size="sm" :options="fields" />
          <SInput v-model="componentValue" label="Value" size="sm" />
          <SButton :label="t('添加覆盖', 'Add override')" size="sm" :disabled="!componentValue.trim()" @click="addOverride" />
        </div>
        <template v-for="(style, target) in edits.overrides" :key="target">
          <div v-for="(override, property) in style" :key="property" class="theme-editor-property">
            <span><code>{{ target }}.{{ property }}</code><small>{{ override }}</small></span>
            <SButton :label="t('移除覆盖', 'Remove override')" icon="trash" icon-only size="sm" variant="ghost" @click="setOverride(target, property, '')" />
          </div>
        </template>
      </section>
    </div>
    <div v-else id="theme-editor-panel-advanced" class="theme-editor-body" role="tabpanel" aria-labelledby="theme-editor-tab-advanced">
      <SInput v-model="query" label="Search tokens" hide-label placeholder="Search tokens…" type="search" size="sm" />
      <details v-for="{ group, names } in rawGroups" :key="group" :open="group === 'color' || Boolean(query)">
        <summary>{{ groupTitles[group] }}</summary>
        <div v-for="name in names" :key="name" class="theme-editor-property">
          <code>{{ name.replace('--sy-astryx-', '--') }}</code>
          <SInput :label="name" hide-label size="sm" :model-value="value(name)" @update:model-value="setToken(name, $event)" />
        </div>
      </details>
    </div>
  </div>
</template>

<style scoped>
.theme-editor { min-width: 0; min-height: 0; display: flex; flex: 1; flex-direction: column; height: 100%; }
.theme-editor-tabs { display: flex; gap: 18px; padding-inline: 16px; border-bottom: 1px solid var(--sy-border); }
.theme-editor-tabs button { padding: 10px 0 8px; border-bottom: 2px solid transparent; background: none; white-space: nowrap; color: var(--sy-text-muted); }
.theme-editor-tabs button[aria-selected=true] { border-color: var(--sy-text); color: var(--sy-text); font-weight: 600; }
.theme-editor-body { flex: auto; min-height: 0; overflow: auto; display: flex; flex-direction: column; gap: 18px; padding: 16px; }
.theme-editor-body h3 { margin-block-end: 10px; font-size: 18px; font-weight: 600; }
.theme-editor-body section + section { border-top: 1px solid var(--sy-border); padding-top: 16px; }
.theme-editor-presets { display: grid; gap: 6px; grid-template-columns: repeat(4, minmax(0, 1fr)); }
.theme-editor-presets button { min-width: 0; display: grid; justify-items: center; gap: 6px; border-radius: 10px; padding: 9px 2px; background: var(--sy-control); color: var(--sy-text); font-size: 12px; }
.theme-editor-presets button[aria-pressed=true] { background: var(--sy-accent); color: var(--sy-accent-on); }
.theme-preset-sample { display: grid; width: 70%; gap: var(--sample-spacing); min-height: 48px; align-content: center; justify-items: center; }
.theme-preset-sample i { width: 85%; height: 6px; border-radius: var(--sample-radius); background: currentColor; opacity: .6; }
.theme-preset-sample i:nth-child(2) { width: 65%; }
.theme-preset-sample i:nth-child(3) { width: 45%; }
.theme-editor-fields { display: grid; gap: 10px; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: end; }
.theme-editor-scale { display: grid; gap: 4px; margin-block-start: 12px; }
.theme-editor-scale > span, .theme-editor-property small { color: var(--sy-text-muted); }
.theme-editor-scale-controls { display: grid; grid-template-columns: minmax(0, 1fr) min(110px, 35%); gap: 8px; align-items: center; }
.theme-editor-segments { display: flex; gap: 2px; padding: 2px; background: var(--sy-control); border-radius: 8px; width: fit-content; }
.theme-editor-segments button { min-height: 28px; padding-inline: 9px; background: transparent; border-radius: 6px; }
.theme-editor-segments button[aria-pressed=true] { color: var(--sy-accent-on); background: var(--sy-accent); }
.theme-editor-body details { border-bottom: 1px solid var(--sy-border); }
.theme-editor-body summary { padding-block: 8px; cursor: pointer; font-weight: 500; }
.theme-editor-colors { display: grid; grid-template-columns: repeat(auto-fit, minmax(105px, 1fr)); gap: 10px; padding-block: 6px 12px; }
.theme-editor-color { display: flex; gap: 6px; align-items: center; font-size: 12px; }
.theme-editor-color span { position: relative; flex: none; width: 22px; height: 22px; border: 1px solid var(--sy-border); border-radius: 5px; }
.theme-editor-color input { position: absolute; inset: 0; width: 100%; padding: 0; opacity: 0; cursor: pointer; }
.theme-editor-color span:focus-within { outline: 2px solid var(--sy-focus); outline-offset: 2px; }
.theme-editor-property { display: grid; grid-template-columns: minmax(0, 1fr) minmax(85px, 42%); align-items: center; gap: 8px; padding-block: 6px; }
.theme-editor-property span { min-width: 0; }
.theme-editor-property code { font-size: 12px; overflow-wrap: anywhere; }
.theme-editor-property small { display: block; margin-top: 3px; }
</style>
