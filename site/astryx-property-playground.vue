<script setup lang="ts">
import { computed, h, reactive, ref, watch } from 'vue'
import type { Component, VNodeChild } from 'vue'
import * as Syntrofic from '../src'
import { SButton, SInput, SNumberField, SSelect, SSwitch, SText } from '../src'
import {
  componentPropertyDoc, initialPropertyState, localComponentSymbol, localPropName, propertyControl,
  type PropertyControl, type PropertyDoc,
} from './astryx-property-model'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ component: string }>()
const componentExports = Syntrofic as unknown as Record<string, unknown>

function isVueComponent(value: unknown): value is Component {
  if (typeof value !== 'object' || value === null) return false
  return 'setup' in value || 'render' in value
}

function componentFor(name: string) {
  const symbol = localComponentSymbol(name)
  const candidate = symbol ? componentExports[symbol] : undefined
  return isVueComponent(candidate) ? candidate : undefined
}

const doc = computed(() => componentPropertyDoc(props.component))
const componentSymbol = computed(() => localComponentSymbol(props.component))
const sourceComponent = computed(() => componentFor(props.component))
const state = reactive<Record<string, unknown>>({})
const showCode = ref(false)
const missingComponent = computed(() => !doc.value || !componentSymbol.value || !sourceComponent.value)
const overlayControl = computed(() => doc.value?.playground?.overlay
  ? doc.value.playground.overlayControl ?? { stateProp: 'isOpen', openValue: true }
  : null)
const closedOverlay = computed(() => Boolean(overlayControl.value)
  && !Object.is(state[overlayControl.value!.stateProp], overlayControl.value!.openValue))
const requiredProps = computed(() => (doc.value?.props ?? []).filter(item => item.required).toSorted((a, b) => a.name.localeCompare(b.name)))
const optionalProps = computed(() => (doc.value?.props ?? []).filter(item => !item.required).toSorted((a, b) => a.name.localeCompare(b.name)))

function initialize() {
  const initial = initialPropertyState(props.component, doc.value?.props ?? [])
  for (const key of Object.keys(state)) delete state[key]
  Object.assign(state, initial)
}
watch([() => props.component, doc], initialize, { immediate: true })

function defaultValue(prop: PropertyDoc) {
  if (prop.name in state) return state[prop.name]
  if (prop.required) {
    const control = propertyControl(prop)
    if (control.kind === 'enum') return control.options[0]?.value
    if (control.kind === 'string') return prop.name === 'label' ? props.component : prop.name
    if (control.kind === 'boolean') return false
    if (control.kind === 'number') return 0
  }
  return undefined
}

function controlFor(prop: PropertyDoc): PropertyControl {
  const control = propertyControl(prop)
  const current = state[prop.name]
  if (prop.name === 'children' && current && typeof current === 'object' && !Array.isArray(current)) {
    const options = prop.slotElements?.map(item => ({ label: item.__element.replace(/^XDS/, ''), component: item.__element })) ?? []
    if (options.length) return { kind: 'slot-list', options }
  }
  return control
}

function enumOptions(prop: PropertyDoc) {
  const control = controlFor(prop)
  if (control.kind !== 'enum') return []
  const options = control.options.map((option, index) => ({ value: String(index), label: option.label }))
  if (control.allowEmpty || !prop.required) options.unshift({ value: 'unset', label: 'None' })
  return options
}

function enumSelection(prop: PropertyDoc) {
  const control = controlFor(prop)
  if (control.kind !== 'enum') return undefined
  const index = control.options.findIndex(option => Object.is(option.value, defaultValue(prop)))
  if (index >= 0) return String(index)
  return control.allowEmpty || !prop.required ? 'unset' : '0'
}

function elementOptions(prop: PropertyDoc) {
  const control = controlFor(prop)
  return control.kind === 'element' ? control.options.map(option => ({ value: option.component, label: option.label })) : []
}

function elementValue(prop: PropertyDoc) {
  const value = state[prop.name]
  return value && typeof value === 'object' && '__element' in value ? String((value as { __element: string }).__element) : ''
}

function updateElement(prop: PropertyDoc, name: string) {
  const descriptor = prop.slotElements?.find(item => item.__element === name)
  setValue(prop.name, descriptor)
}

function setValue(name: string, value: unknown) {
  state[name] = value
}

function enumValue(prop: PropertyDoc, value: string) {
  const control = propertyControl(prop)
  if (control.kind !== 'enum') return value
  return control.options[Number(value)]?.value
}

function propertyLabel(prop: PropertyDoc) {
  return prop.name.replace(/([A-Z])/g, ' $1').replace(/^./, char => char.toUpperCase())
}

function baseSymbol(elementName: string): string {
  const normalized = elementName.replace(/^XDS/, '')
  return localComponentSymbol(normalized) ?? (normalized.startsWith('S') ? normalized : `S${normalized}`)
}

type ElementDescriptor = { __element: string; props?: Record<string, unknown>; children?: unknown }

function elementDescriptor(value: unknown): ElementDescriptor | undefined {
  return value && typeof value === 'object' && '__element' in value ? value as ElementDescriptor : undefined
}

function descriptorProps(symbol: string, values: Record<string, unknown> = {}) {
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [localPropName(symbol, key), value]))
}

function resolveDescriptor(value: unknown): VNodeChild {
  if (value == null || typeof value === 'boolean') return null
  if (typeof value === 'string' || typeof value === 'number') return value
  if (Array.isArray(value)) return value.map(resolveDescriptor)
  const descriptor = elementDescriptor(value)
  if (!descriptor) return null
  const symbol = baseSymbol(descriptor.__element)
  const component = componentFor(symbol)
  if (!component) return descriptor.children == null ? null : resolveDescriptor(descriptor.children)
  const child = descriptor.children === undefined ? undefined : { default: () => resolveDescriptor(descriptor.children) }
  return h(component, resolvePropValue(descriptorProps(symbol, descriptor.props)) as Record<string, unknown>, child)
}

function resolvePropValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(resolvePropValue)
  if (value && typeof value === 'object') {
    if ('__element' in value) return resolveDescriptor(value)
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, resolvePropValue(item)]))
  }
  return value
}

const slotNames: Record<string, string> = {
  children: 'default', startContent: 'start', endContent: 'end',
  leadingContent: 'leading', trailingContent: 'trailing',
}

function slotName(propName: string, value?: unknown) {
  const named = slotNames[propName] ?? (/Content$/.test(propName) ? propName.replace(/Content$/, '').replace(/^./, c => c.toLowerCase()) : undefined)
  if (named) return named
  const descriptor = value && typeof value === 'object' && '__element' in value
  if (!descriptor) return undefined
  if (['SButton', 'SIconButton'].includes(componentSymbol.value ?? '') && propName === 'icon') return 'start'
  if (componentSymbol.value === 'STab' && propName === 'icon') return 'icon'
  if (componentSymbol.value === 'STab' && propName === 'selectedIcon') return 'selected-icon'
  if (['SInput', 'STextField', 'SNumberField'].includes(componentSymbol.value ?? '') && propName === 'startIcon') return 'start'
  if (['SInput', 'STextField', 'SNumberField'].includes(componentSymbol.value ?? '') && propName === 'endIcon') return 'end'
  return undefined
}

const attributeState = computed(() => {
  const result: Record<string, unknown> = {}
  const componentDoc = doc.value
  if (!componentDoc) return result
  for (const prop of componentDoc.props) {
    if (slotName(prop.name, defaultValue(prop)) || prop.name.startsWith('on')) continue
    const value = defaultValue(prop)
    if (value === undefined) continue
    const name = localPropName(props.component, prop.name)
    result[name] = value
  }
  if (props.component === 'IconButton') result.iconOnly = true
  return result
})

const previewEvents = computed(() => {
  const events: Array<[eventName: string, stateProp: string]> = []
  const componentDoc = doc.value
  if (!componentDoc) return events
  const stateProps = new Set(componentDoc.props.map(prop => prop.name))
  for (const prop of componentDoc.props) {
    if (!prop.name.startsWith('on')) continue
    const suffix = prop.name.slice(2, -6)
    const stateProp = prop.name === 'onChange' ? 'value' : 'is' + suffix
    if (!prop.name.endsWith('Change') || !stateProps.has(stateProp)) continue
    events.push([localPropName(props.component, prop.name), stateProp])
  }
  return events
})

const previewSlots = computed(() => {
  const slots: Record<string, unknown> = {}
  for (const prop of doc.value?.props ?? []) {
    const value = defaultValue(prop)
    const name = slotName(prop.name, value)
    if (name && value !== undefined) slots[name] = value
  }
  return slots
})

function renderComponent() {
  const Component = sourceComponent.value
  if (!Component) return null
  const attributes = resolvePropValue(attributeState.value) as Record<string, unknown>
  for (const [event, property] of previewEvents.value) {
    attributes[event] = (value: unknown) => setValue(property, value)
  }
  const slots = Object.fromEntries(Object.entries(previewSlots.value).map(([name, value]) => [name, () => resolveDescriptor(value)]))
  return h(Component, attributes, slots)
}

function renderWrapper() {
  const wrapper = doc.value?.playground?.wrapper
  if (!wrapper) return renderComponent()
  const symbol = baseSymbol(wrapper.component)
  const Wrapper = componentFor(symbol)
  if (!Wrapper) return renderComponent()
  const wrapperProps = descriptorProps(symbol, wrapper.props)
  if (wrapper.slotProp) wrapperProps[localPropName(wrapper.component, wrapper.slotProp)] = renderComponent()
  return h(Wrapper, wrapperProps, wrapper.slotProp ? undefined : { default: renderComponent })
}

function codeLiteral(value: unknown): string {
  return (JSON.stringify(value) ?? 'undefined').replaceAll('<', '\\u003c')
}

function codeValue(value: unknown, imports: Set<string>): string {
  if (Array.isArray(value)) return `[${value.map(item => codeValue(item, imports)).join(', ')}]`
  if (!value || typeof value !== 'object') return codeLiteral(value)
  const descriptor = elementDescriptor(value)
  if (descriptor) {
    const symbol = baseSymbol(descriptor.__element)
    if (!componentFor(symbol)) return codeValue(descriptor.children, imports)
    imports.add(symbol)
    const attrs = codeValue(descriptorProps(symbol, descriptor.props), imports)
    const body = descriptor.children === undefined ? '' : `, { default: () => ${codeValue(descriptor.children, imports)} }`
    return `h(${symbol}, ${attrs}${body})`
  }
  const rows = Object.entries(value).map(([key, item]) => `${codeLiteral(key)}: ${codeValue(item, imports)}`)
  return '{ ' + rows.join(', ') + ' }'
}

const code = computed(() => {
  const symbol = componentSymbol.value
  if (!symbol || !sourceComponent.value) return ''
  const imports = new Set([symbol])
  const attrs = Object.entries(attributeState.value).map(([key, value]) => `  ${codeLiteral(key)}: ${codeValue(value, imports)},`).join('\n')
  const slots = Object.entries(previewSlots.value).map(([name, value]) => `${codeLiteral(name)}: () => ${codeValue(value, imports)}`).join(', ')
  const events = previewEvents.value.map(([event, property]) =>
    `attributes[${codeLiteral(event)}] = (value) => { attributes[${codeLiteral(localPropName(props.component, property))}] = value }`)
  let preview = `h(${symbol}, attributes${slots ? `, { ${slots} }` : ''})`
  const wrapper = doc.value?.playground?.wrapper
  if (wrapper) {
    const wrapperSymbol = baseSymbol(wrapper.component)
    if (componentFor(wrapperSymbol)) {
      imports.add(wrapperSymbol)
      const wrapperAttrs = codeValue(descriptorProps(wrapperSymbol, wrapper.props), imports)
      preview = wrapper.slotProp
        ? `h(${wrapperSymbol}, { ...${wrapperAttrs}, [${codeLiteral(localPropName(wrapperSymbol, wrapper.slotProp))}]: ${preview} })`
        : `h(${wrapperSymbol}, ${wrapperAttrs}, { default: () => ${preview} })`
    }
  }
  return ['<script setup>', "import { h, shallowReactive } from 'vue'", `import { ${[...imports].join(', ')} } from '@syntrofic/ui'`,
    "import '@syntrofic/ui/style.css'", '', 'const attributes = shallowReactive({', attrs, '})', ...events,
    '', `const Preview = () => ${preview}`, '<\/script>', '', '<template>', '  <Preview />', '</template>'].join('\n')
})

function statusValue(prop: PropertyDoc) {
  const current = state[prop.name]
  return current && typeof current === 'object' && 'type' in current ? String((current as { type: string }).type) : 'none'
}

function updateStatus(prop: PropertyDoc, value: string) {
  setValue(prop.name, value === 'none' ? undefined : { type: value, message: `${value[0].toUpperCase()}${value.slice(1)} status message` })
}

function addSlot(prop: PropertyDoc) {
  const current = Array.isArray(state[prop.name]) ? state[prop.name] as unknown[] : []
  const exemplar = prop.slotElements?.[0]
  if (!exemplar) return
  const next = current.length + 1
  const descriptor = structuredClone(exemplar)
  const childProps = descriptor.props ??= {}
  if (typeof childProps.label === 'string') childProps.label += ` ${next}`
  if (typeof childProps.value === 'string') childProps.value += `-${next}`
  setValue(prop.name, [...current, descriptor])
}

function removeSlot(prop: PropertyDoc) {
  const current = Array.isArray(state[prop.name]) ? state[prop.name] as unknown[] : []
  setValue(prop.name, current.slice(0, -1))
}
</script>

<template>
  <div class="astryx-property-playground" :data-component="component">
    <section class="astryx-property-preview" :aria-label="`${component} live preview`">
      <div class="astryx-property-preview__stage" :data-code="showCode || undefined">
        <SButton class="astryx-property-preview__code-toggle" size="sm" variant="ghost" icon="code"
          icon-only :aria-label="showCode ? 'Show preview' : 'Show code'"
          :tooltip="showCode ? 'Show preview' : 'Show code'" @click="showCode = !showCode" />
        <pre v-if="showCode"><code>{{ code }}</code></pre>
        <template v-else-if="missingComponent"><SText type="supporting" color="secondary">Interactive preview is not available for this component.</SText></template>
        <template v-else-if="closedOverlay"><div class="astryx-property-preview__closed"><SText type="supporting" color="secondary">This component opens as an overlay and is currently closed.</SText><SButton size="sm" variant="secondary" label="Open preview" @click="setValue(overlayControl!.stateProp, overlayControl!.openValue)" /></div></template>
        <component :is="renderWrapper" v-else />
      </div>
    </section>

    <section v-if="doc?.props.length" class="astryx-property-table" aria-label="Component properties">
      <h2>Props</h2>
      <template v-for="[heading, rows] in [['Required', requiredProps], ['Optional', optionalProps]]" :key="heading">
        <template v-if="rows.length">
          <h3>{{ heading }}</h3>
          <article v-for="prop in rows" :key="prop.name" class="astryx-property-row">
            <strong>{{ prop.name }}</strong>
            <div class="astryx-property-row__meta"><code>{{ prop.type }}</code><p v-if="prop.description">{{ prop.description }}</p></div>
            <div v-if="!['callback', 'unknown'].includes(controlFor(prop).kind)" class="astryx-property-row__control">
              <template v-if="controlFor(prop).kind === 'boolean'">
                <SSwitch :model-value="defaultValue(prop) === true" :label="propertyLabel(prop)" hide-label @update:model-value="setValue(prop.name, $event)" />
              </template>
              <template v-else-if="controlFor(prop).kind === 'enum'">
                <SSelect :model-value="enumSelection(prop)" :label="propertyLabel(prop)" :options="enumOptions(prop)" hide-label @update:model-value="setValue(prop.name, enumValue(prop, $event))" />
              </template>
              <template v-else-if="controlFor(prop).kind === 'number'">
                <SNumberField :model-value="typeof defaultValue(prop) === 'number' ? Number(defaultValue(prop)) : undefined"
                  :label="propertyLabel(prop)" hide-label :placeholder="prop.required ? undefined : 'unset'" :clearable="!prop.required" @update:model-value="setValue(prop.name, $event)" />
              </template>
              <template v-else-if="controlFor(prop).kind === 'string'">
                <SInput :model-value="String(defaultValue(prop) ?? '')" :label="propertyLabel(prop)" hide-label placeholder="value" @update:model-value="setValue(prop.name, $event)" />
              </template>
              <template v-else-if="controlFor(prop).kind === 'status'">
                <SSelect :model-value="statusValue(prop)" :label="propertyLabel(prop)" hide-label :options="[{ value: 'none', label: 'None' }, { value: 'error', label: 'Error' }, { value: 'warning', label: 'Warning' }, { value: 'success', label: 'Success' }]" @update:model-value="updateStatus(prop, $event)" />
              </template>
              <template v-else-if="controlFor(prop).kind === 'element'">
                <SSelect :model-value="elementValue(prop)" :label="propertyLabel(prop)" hide-label :options="elementOptions(prop)" @update:model-value="updateElement(prop, $event)" />
              </template>
              <template v-else-if="controlFor(prop).kind === 'slot-list'">
                <div class="astryx-property-row__slot-tools"><span>{{ Array.isArray(state[prop.name]) ? state[prop.name].length : 0 }} items</span><SButton size="sm" variant="secondary" label="Add item" @click="addSlot(prop)" /><SButton size="sm" variant="ghost" label="Remove item" :disabled="!Array.isArray(state[prop.name]) || state[prop.name].length === 0" @click="removeSlot(prop)" /></div>
              </template>
            </div>
          </article>
        </template>
      </template>
    </section>
  </div>
</template>

<style scoped>
.astryx-property-playground { display:grid; gap:1.5rem; }
.astryx-property-preview { position:sticky; inset-block-start:var(--site-header-offset, 48px); z-index:4; max-height:400px; overflow:auto; border:1px solid var(--sy-astryx-color-border-emphasized, var(--sy-border)); border-radius:var(--sy-astryx-radius-container); background:var(--sy-surface); backdrop-filter:blur(16px); }
.astryx-property-preview__stage { position:relative; display:grid; min-height:200px; place-items:center; padding:var(--sy-astryx-spacing-4, 16px); overflow:auto; background:var(--sy-astryx-color-background-muted, #f6f7f8); }
.astryx-property-preview__code-toggle { position:absolute; inset-block-start:var(--sy-astryx-spacing-2, 8px); inset-inline-end:var(--sy-astryx-spacing-2, 8px); z-index:2; }
.astryx-property-preview__stage pre { width:100%; min-height:200px; margin:0; padding:1rem 2.5rem 1rem 1rem; overflow:auto; font:.85rem/1.6 var(--sy-font-mono, monospace); }
.astryx-property-preview__closed { display:grid; justify-items:center; gap:.8rem; padding:24px 16px; text-align:center; }
.astryx-property-table { display:grid; gap:0; }
.astryx-property-table > h2 { margin:0 0 12px; font-size:var(--sy-astryx-text-heading-3-size, 1.25rem); }
.astryx-property-table h3 { margin:8px 0 0; color:var(--sy-text-secondary); font-size:var(--sy-astryx-text-heading-4-size, 1rem); font-weight:600; }
.astryx-property-row { display:flex; gap:var(--sy-astryx-spacing-3); align-items:flex-start; padding:var(--sy-astryx-spacing-1-5) 0; border-block-start:var(--sy-border-width) solid var(--sy-border); }
.astryx-property-row > strong { flex:0 0 200px; font-weight:var(--sy-astryx-font-weight-bold); overflow-wrap:anywhere; }
.astryx-property-row__meta { flex:1; min-inline-size:0; }
.astryx-property-row__meta code { display:block; color:var(--sy-text-muted); font-size:var(--sy-astryx-text-code-size); white-space:normal; overflow-wrap:anywhere; }
.astryx-property-row__meta p { margin:var(--sy-astryx-spacing-1-5) 0 0; color:var(--sy-text-muted); }
.astryx-property-row__control { flex:0 0 200px; }
.astryx-property-row__control :deep(.sy-input), .astryx-property-row__control :deep(.sy-select), .astryx-property-row__control :deep(.sy-number-field) { width:100%; }
.astryx-property-row__slot-tools { display:flex; align-items:center; justify-content:flex-end; flex-wrap:wrap; gap:.35rem; }
@media(max-width:768px) { .astryx-property-row { flex-direction:column; align-items:stretch; gap:var(--sy-astryx-spacing-2); padding-block:var(--sy-astryx-spacing-2); } .astryx-property-row > strong, .astryx-property-row__control { flex-basis:auto; } }
</style>
