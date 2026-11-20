<script setup lang="ts" generic="Multiple extends boolean = false">
import {
  SelectContent, SelectGroup, SelectItem, SelectItemText, SelectLabel, SelectRoot,
  SelectTrigger, SelectValue, SelectViewport,
} from 'reka-ui'
import { computed, nextTick, useId, useTemplateRef, watch } from 'vue'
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
  multiple?: Multiple
  clearable?: boolean
  clearLabel?: string
  emptyText?: string
  direction?: 'ltr' | 'rtl'
  locale?: string
}>(), { clearLabel: 'Clear selection', emptyText: 'No options' })

type Selection = Multiple extends true ? string[] : string
const model = defineModel<Selection>()
const open = defineModel<boolean>('open')
const fieldId = `sy-select-${useId()}`
const list = useTemplateRef<HTMLDivElement>('list')
const trigger = useTemplateRef<InstanceType<typeof SelectTrigger>>('trigger')
const selected = computed(() => props.multiple
  ? (Array.isArray(model.value) ? model.value : [])
  : typeof model.value === 'string' ? model.value : undefined)
const chosen = computed(() => new Set(Array.isArray(selected.value) ? selected.value : [selected.value]))
const groupList = computed(() => {
  const groups = new Map<string | undefined, SelectOption[]>()
  for (const option of props.options) {
    const group = groups.get(option.group) ?? []
    group.push(option)
    groups.set(option.group, group)
  }
  return [...groups]
})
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

function describedBy(...ids: unknown[]) {
  return ids.filter(Boolean).join(' ') || undefined
}

function updateSelection(value: unknown) {
  const current = props.multiple
    ? (Array.isArray(value) ? value.filter(key => typeof key === 'string') : [])
    : (typeof value === 'string' ? value : undefined)
  model.value = current as Selection | undefined
}

function clear() {
  if (props.disabled || !hasValue.value) return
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
  <div class="sy-field" :data-invalid="Boolean(error)">
    <label v-if="label" class="sy-field__label" :for="id ?? fieldId">{{ label }}</label>
    <div class="sy-select__field-content">
      <SelectRoot
        :model-value="selected"
        :open="open ?? false"
        :name="name"
        :form="form"
        :autocomplete="autocomplete"
        :required="required"
        :disabled="disabled"
        :multiple="Boolean(multiple)"
        :dir="direction"
        @update:model-value="updateSelection"
        @update:open="open = $event"
      >
        <div class="sy-select" :data-clearable="clearable || undefined">
          <SelectTrigger
            ref="trigger"
            v-bind="error ? { ...$attrs, 'aria-invalid': true } : $attrs"
            :id="id ?? fieldId"
            class="sy-field__control sy-select__control"
            data-sy-focus-target
            :aria-describedby="describedBy(
              $attrs['aria-describedby'],
              description && `${fieldId}-description`,
              error && `${fieldId}-error`,
            )"
          >
            <SelectValue class="sy-select__value" :placeholder="placeholder">
              <SMotionText :value="valueLabel" />
            </SelectValue>
            <span class="sy-select__arrow" aria-hidden="true"></span>
          </SelectTrigger>
          <SButton
            v-if="clearable"
            variant="ghost"
            size="sm"
            class="sy-select__clear"
            :aria-label="clearLabel"
            :data-visible="hasValue || undefined"
            :aria-hidden="!hasValue || undefined"
            :disabled="disabled || !hasValue"
            @click="clear"
          >×</SButton>
        </div>
        <SelectContent
          class="sy-select__popup"
          position="popper"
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
                  :value="option.value"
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
    </div>
    <p v-if="description" :id="`${fieldId}-description`" class="sy-field__hint">{{ description }}</p>
    <p v-if="error" :id="`${fieldId}-error`" class="sy-field__error">{{ error }}</p>
  </div>
</template>
