<script setup lang="ts" generic="Multiple extends boolean = false">
import {
  SelectContent, SelectGroup, SelectItem, SelectItemText, SelectLabel, SelectRoot,
  SelectTrigger, SelectValue, SelectViewport,
} from 'reka-ui'
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import { useTextControl } from '../internal/field'
import { groupOptions } from '../internal/collection'
import { onFormReset } from '../internal/form-reset'
import SButton from './SButton.vue'
import SMotionText from './SMotionText.vue'
import type { SelectOption } from '../types'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  id?: string
  name?: string
  form?: string
  autocomplete?: string
  label?: string
  description?: string
  error?: string
  placeholder?: string
  options: readonly SelectOption[]
  disabled?: boolean
  required?: boolean
  multiple?: Multiple & boolean
  clearable?: boolean
  clearLabel?: string
  emptyText?: string
  direction?: 'ltr' | 'rtl'
  locale?: string
  inline?: boolean
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
}>(), { clearLabel: 'Clear selection', emptyText: 'No options' })

defineSlots<{
  leading(): unknown
  value(props: { text: string; selected: string | string[] | undefined }): unknown
  indicator(props: { open: boolean }): unknown
}>()

type Selection = Multiple extends true ? string[] : string
const model = defineModel<Selection>()
const open = defineModel<boolean>('open')
const list = useTemplateRef<HTMLDivElement>('list')
const trigger = useTemplateRef<InstanceType<typeof SelectTrigger>>('trigger')
const native = useTemplateRef<HTMLSelectElement>('native')
const { id: controlId, hintId, errorId, disabled: controlDisabled, required: controlRequired, invalid, controlAttrs }
  = useTextControl(props, 'sy-select')
const selected = computed(() => props.multiple
  ? (Array.isArray(model.value) ? model.value : [])
  : typeof model.value === 'string' ? model.value : undefined)
const encode = (value: string) => `option:${value}`
const decode = (value: string) => value.slice('option:'.length)
const rekaValue = computed(() => {
  const value = selected.value
  return Array.isArray(value) ? value.map(encode) : typeof value === 'string' ? encode(value) : undefined
})
const chosen = computed(() => new Set(Array.isArray(selected.value) ? selected.value : [selected.value]))
const defaultValues = new Set(chosen.value)
const nativeValue = computed({
  get: () => selected.value ?? '',
  set: updateSelection,
})
onFormReset(() => native.value, () => {
  const values = [...defaultValues]
  updateSelection(props.multiple ? values : values[0])
})
const groupList = computed(() => groupOptions(props.options))
const hasValue = computed(() => Array.isArray(selected.value) ? selected.value.length > 0 : selected.value !== undefined)
const valueLabel = computed(() => {
  const labels = new Map(props.options.map(option => [option.value, option.label]))
  const value = selected.value
  if (Array.isArray(value)) {
    const names = value.map(key => labels.get(key) ?? key)
    return new Intl.ListFormat(props.locale, { style: 'short' }).format(names) || props.placeholder || ''
  }
  return value === undefined ? props.placeholder ?? '' : labels.get(value) ?? value
})

function updateSelection(value: unknown) {
  const current = props.multiple
    ? (Array.isArray(value) ? value.filter(key => typeof key === 'string') : [])
    : (typeof value === 'string' ? value : undefined)
  model.value = current as Selection | undefined
}

function updateRekaSelection(value: unknown) {
  const decoded = Array.isArray(value)
    ? value.filter((option): option is string => typeof option === 'string').map(decode)
    : typeof value === 'string' ? decode(value) : undefined
  updateSelection(decoded)
}

function clear() {
  if (controlDisabled.value || !hasValue.value) return
  updateSelection(undefined)
  trigger.value?.$el.focus()
}

function positionHighlight(option: HTMLElement | null) {
  const surface = list.value
  if (!surface) return
  if (!option) {
    delete surface.dataset.highlighted
    return
  }

  const size = option.offsetHeight
  const y = option.getBoundingClientRect().top - surface.getBoundingClientRect().top
  surface.style.setProperty('--sy-option-y', `${y}px`)
  surface.style.setProperty('--sy-option-height', `${size}px`)
  surface.dataset.highlighted = ''
}

function moveHighlight(event: FocusEvent) {
  positionHighlight(event.target instanceof HTMLElement ? event.target.closest('[data-sy-option]') : null)
}

watch(() => list.value, async element => {
  if (!element) return
  await nextTick()
  if (element !== list.value) return
  const option = element.querySelector<HTMLElement>('[data-highlighted], [data-state="checked"]')
  positionHighlight(option)
})
</script>

<template>
  <component :is="inline ? 'span' : 'div'" class="sy-field" :data-invalid="invalid">
    <label v-if="label" class="sy-field__label" :for="controlId">{{ label }}</label>
    <component :is="inline ? 'span' : 'div'" class="sy-select__field-content">
      <SelectRoot
        :model-value="rekaValue"
        :open="open ?? false"
        :required="controlRequired"
        :disabled="controlDisabled"
        :multiple="Boolean(multiple)"
        :dir="direction"
        @update:model-value="updateRekaSelection"
        @update:open="open = $event"
      >
        <component :is="inline ? 'span' : 'div'" class="sy-select" :data-clearable="clearable || undefined">
          <SelectTrigger
            ref="trigger"
            v-bind="controlAttrs()"
            :id="controlId"
            class="sy-field__control sy-select__control"
            data-sy-focus-target
          >
            <slot name="leading" />
            <SelectValue class="sy-select__value" :placeholder="placeholder">
              <slot name="value" :text="valueLabel" :selected="selected"><SMotionText :value="valueLabel" /></slot>
            </SelectValue>
            <slot name="indicator" :open="Boolean(open)"><span class="sy-select__arrow" aria-hidden="true"></span></slot>
          </SelectTrigger>
          <SButton
            v-if="clearable"
            variant="ghost"
            size="sm"
            class="sy-select__clear"
            :aria-label="clearLabel"
            :data-visible="hasValue || undefined"
            :aria-hidden="!hasValue || undefined"
            :disabled="controlDisabled || !hasValue"
            @click="clear"
          >×</SButton>
        </component>
        <SelectContent
          class="sy-select__popup"
          position="popper"
          :side="side"
          :align="align"
          :side-offset="6"
          :collision-padding="10"
        >
          <SelectViewport class="sy-select__viewport">
            <div ref="list" class="sy-select__list" @focusin="moveHighlight">
              <SelectGroup v-for="([group, items], i) in groupList" :key="group ?? i" class="sy-select__group">
                <SelectLabel v-if="group" class="sy-select__group-label">{{ group }}</SelectLabel>
                <SelectItem
                  v-for="option in items"
                  :key="option.value"
                  :value="encode(option.value)"
                  :disabled="option.disabled"
                  class="sy-select__option"
                  data-sy-option
                >
                  <SelectItemText>{{ option.label }}</SelectItemText>
                  <span class="sy-select__mark" :data-checked="chosen.has(option.value) || undefined" aria-hidden="true"></span>
                </SelectItem>
              </SelectGroup>
              <p v-if="!options.length" class="sy-select__empty">{{ emptyText }}</p>
            </div>
          </SelectViewport>
        </SelectContent>
      </SelectRoot>
      <select
        v-if="name || controlRequired"
        ref="native"
        v-model="nativeValue"
        tabindex="-1"
        aria-hidden="true"
        class="sy-visually-hidden"
        :name="name"
        :form="form"
        :autocomplete="autocomplete"
        :multiple="Boolean(multiple)"
        :required="controlRequired"
        :disabled="controlDisabled"
        @invalid="trigger?.$el.focus()"
      >
        <option v-if="!multiple && !options.some(option => option.value === '')" value="" disabled :defaultSelected.prop="defaultValues.has(undefined)"></option>
        <option
          v-for="option in options"
          :key="option.value"
          :value="option.value"
          :disabled="option.disabled"
          :defaultSelected.prop="defaultValues.has(option.value)"
        >{{ option.label }}</option>
      </select>
    </component>
    <component :is="inline ? 'span' : 'p'" v-if="description" :id="hintId" class="sy-field__hint">{{ description }}</component>
    <component :is="inline ? 'span' : 'p'" v-if="error" :id="errorId" class="sy-field__error">{{ error }}</component>
  </component>
</template>
