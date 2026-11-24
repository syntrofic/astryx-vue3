<script setup lang="ts">
// Adapted from Astryx's in-preview PropertyEditor. Copyright (c) Meta Platforms, Inc. MIT.
import { computed, ref, watch } from 'vue'
import { SButton, SInput, SNumberField, SSelect, SSwitch } from '../src'
import { componentPropertyDoc, initialPropertyState, localPropName, propertyControl } from './astryx-property-model'
import { instanceAttribute, readPlaygroundInstance, updatePlaygroundAttribute, type PreviewTarget } from './playground-instance'
import { siteText as t } from './locale'

const props = defineProps<{ source: string; selected: PreviewTarget | null }>()
const emit = defineEmits<{ apply: [source: string]; close: [] }>()
const original = ref('')
const draft = ref('')
const range = ref<PreviewTarget | null>(null)
watch(() => [props.source, props.selected] as const, ([source, selection]) => {
  original.value = source
  draft.value = source
  range.value = selection
}, { immediate: true })
const instance = computed(() => range.value ? readPlaygroundInstance(draft.value, range.value) : undefined)
const component = computed(() => props.selected ? componentPropertyDoc(props.selected.name) : undefined)
const defaults = computed(() => component.value ? initialPropertyState(component.value.name, component.value.props) : {})
const rows = computed(() => component.value?.props.filter(prop => !['children', 'ref', 'xstyle', 'style', 'className'].includes(prop.name)
  && !prop.name.startsWith('on') && !['ReactNode', 'StyleXStyles', 'AriaRole'].includes(prop.type.trim())).map(prop => {
  const name = localPropName(component.value!.name, prop.name)
  const attribute = instance.value ? instanceAttribute(instance.value, name) : undefined
  const control = propertyControl(prop)
  return {
    prop, name, control, attribute,
    value: attribute?.literal ?? defaults.value[prop.name],
    editable: !attribute?.dynamic && ['boolean', 'number', 'string', 'enum'].includes(control.kind),
  }
  }).filter(row => ['boolean', 'number', 'string', 'enum'].includes(row.control.kind))
    .sort((a, b) => Number(Boolean(b.prop.required)) - Number(Boolean(a.prop.required))) ?? [])

function update(name: string, value: unknown) {
  const current = range.value
  if (!current || typeof value !== 'boolean' && typeof value !== 'number' && typeof value !== 'string' && value != null) return
  const before = draft.value
  const next = updatePlaygroundAttribute(before, current, name, value === '' || value == null ? undefined : value)
  draft.value = next
  if (next !== before) range.value = { ...current, end: current.end + next.length - before.length }
}

function changeEnum(name: string, encoded: unknown) {
  if (typeof encoded !== 'string') return
  update(name, encoded === '' ? undefined : JSON.parse(encoded))
}

function apply() {
  if (props.source === original.value && draft.value !== original.value) emit('apply', draft.value)
}
</script>

<template>
  <section class="playground-instance-editor" :aria-label="t('组件属性', 'Component properties')">
    <div v-if="component && instance && rows.length" class="playground-instance-rows">
      <div v-for="row in rows" :key="row.prop.name" class="playground-instance-row">
        <div class="playground-property-name">{{ row.name }}</div>
        <span v-if="!row.editable" class="playground-instance-locked">{{ row.attribute ? t('由代码设置', 'Set in code') : '—' }}</span>
        <SSwitch v-else-if="row.control.kind === 'boolean'" :label="row.name" hide-label
          :model-value="row.value === true" @update:model-value="update(row.name, $event)" />
        <SNumberField v-else-if="row.control.kind === 'number'" :label="row.name" hide-label size="sm" clearable :placeholder="row.prop.required ? undefined : 'unset'"
          :model-value="typeof row.value === 'number' ? row.value : null" @update:model-value="update(row.name, $event)" />
        <SSelect v-else-if="row.control.kind === 'enum'" :label="row.name" hide-label size="sm"
          :model-value="row.value == null ? '' : JSON.stringify(row.value)"
          :options="[...(!row.prop.required ? [{value:'',label:t('未设置','Unset')}] : []),
            ...row.control.options.map(option => ({ label: option.label, value: JSON.stringify(option.value) }))]"
          @update:model-value="changeEnum(row.name, $event)" />
        <SInput v-else :label="row.name" hide-label size="sm" clearable
          :model-value="typeof row.value === 'string' ? row.value : ''" @update:model-value="update(row.name, $event)" />
      </div>
    </div>
    <p v-else class="playground-instance-empty">{{ t('选择预览中带可编辑属性的组件。', 'Select a component with editable properties in the preview.') }}</p>
    <footer><SButton :label="t('应用', 'Apply')" variant="primary" width="fill" :disabled="draft === original" @click="apply" /></footer>
  </section>
</template>

<style scoped>
.playground-instance-editor { display: flex; flex-direction: column; width: min(100%, 25rem); color: var(--sy-text); background: var(--sy-surface); }
.playground-instance-rows { max-height: min(360px, 45vh); overflow: auto; padding: 12px; }
.playground-instance-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(76px, 160px); gap: 12px; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--sy-border); }
.playground-property-name { color: var(--sy-text); font-size: .875rem; font-weight: 700; overflow-wrap: anywhere; }
.playground-instance-locked { display: block; color: var(--sy-text-muted); font-size: 12px; }
.playground-instance-empty { padding: 20px 12px; color: var(--sy-text-muted); }
.playground-instance-editor > footer { padding: 12px; border-top: 1px solid var(--sy-border); }
</style>
