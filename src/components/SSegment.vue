<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { ToggleGroupItem, ToggleGroupRoot } from 'reka-ui'
import { onFormReset } from '../internal/form-reset'
import type { ButtonSize, ToggleItem } from '../types'

const props = withDefaults(defineProps<{
  items: readonly ToggleItem[]
  label: string
  name?: string
  form?: string
  defaultValue?: string | null
  disabled?: boolean
  allowEmpty?: boolean
  showSeparators?: boolean
  expandLabels?: boolean
  fullWidth?: boolean
  size?: ButtonSize
  variant?: 'default' | 'ghost'
  orientation?: 'horizontal' | 'vertical'
  direction?: 'ltr' | 'rtl'
  loop?: boolean
}>(), { size: 'md', variant: 'default', orientation: 'horizontal', loop: true })
const model = defineModel<string | null>()
const emit = defineEmits<{ change: [value: string | null] }>()
defineSlots<{
  item(props: { item: ToggleItem; selected: boolean }): unknown
  icon(props: { item: ToggleItem; selected: boolean }): unknown
}>()
const host = useTemplateRef<HTMLDivElement>('host')
const native = useTemplateRef<HTMLInputElement>('native')
const value = computed(() => {
  const desired = model.value !== undefined ? model.value : props.defaultValue
  if (desired === null) return null
  if (desired !== undefined && props.items.some(item => item.value === desired)) return desired
  return props.allowEmpty ? null : props.items.find(item => !item.disabled)?.value ?? null
})
const initial = model.value
let resize: ResizeObserver | undefined

function select(next: unknown) {
  if (props.disabled) return
  const chosen = typeof next === 'string' && props.items.some(item => item.value === next && !item.disabled) ? next : null
  if ((!props.allowEmpty && chosen === null) || value.value === chosen) return
  model.value = chosen
  emit('change', chosen)
}

function measure() {
  const rail = host.value?.querySelector<HTMLElement>('.sy-segment__rail')
  if (!rail) return
  const active = rail.querySelector<HTMLElement>('[data-sy-segment-item][data-state="on"]')
  if (active && active.offsetWidth > 0 && active.offsetHeight > 0) {
    rail.style.setProperty('--sy-segment-x', `${active.offsetLeft}px`)
    rail.style.setProperty('--sy-segment-y', `${active.offsetTop}px`)
    rail.style.setProperty('--sy-segment-width', `${active.offsetWidth}px`)
    rail.style.setProperty('--sy-segment-height', `${active.offsetHeight}px`)
    rail.setAttribute('data-indicator', '')
  } else {
    rail.removeAttribute('data-indicator')
  }
  rail.setAttribute('data-measured', '')
}

function observe() {
  const rail = host.value?.querySelector<HTMLElement>('.sy-segment__rail')
  if (!rail) return
  resize?.disconnect()
  resize?.observe(rail)
  for (const item of rail.querySelectorAll('[data-sy-segment-item]')) resize?.observe(item)
  measure()
}

onMounted(() => {
  if (typeof ResizeObserver === 'function') resize = new ResizeObserver(measure)
  observe()
})
watch(() => [props.items, props.orientation, props.direction] as const, observe, { flush: 'post' })
watch(value, measure, { flush: 'post' })
onBeforeUnmount(() => resize?.disconnect())
onFormReset(() => native.value, () => { model.value = initial })
</script>

<template>
  <div ref="host" class="sy-segment" :data-size="size" :data-variant="variant" :data-full-width="fullWidth || undefined"
    :data-orientation="orientation" :data-expand="expandLabels && Boolean($slots.icon) || undefined">
    <ToggleGroupRoot class="sy-segment__rail" :aria-label="label" type="single" :disabled="disabled"
      :model-value="value" :orientation="orientation" :dir="direction" :loop="loop" @update:model-value="select">
      <span class="sy-segment__indicator" aria-hidden="true" />
      <ToggleGroupItem v-for="(item, index) in items" :key="item.value" class="sy-segment__item" data-sy-segment-item
        :value="item.value" :disabled="item.disabled" :aria-label="item.label">
        <span v-if="showSeparators && index > 0" class="sy-segment__separator"
          :data-hidden="value === item.value || value === items[index - 1].value || undefined" aria-hidden="true" />
        <span v-if="$slots.icon" class="sy-segment__icon" aria-hidden="true"><slot name="icon" :item="item" :selected="value === item.value" /></span>
        <span class="sy-segment__label"><span class="sy-segment__text"><slot name="item" :item="item" :selected="value === item.value">{{ item.label }}</slot></span></span>
      </ToggleGroupItem>
    </ToggleGroupRoot>
    <input v-if="name" ref="native" type="hidden" :name="name" :form="form" :value="value ?? ''" :disabled="disabled">
  </div>
</template>
