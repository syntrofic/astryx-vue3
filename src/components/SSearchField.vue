<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { useTextControl, type TextControlProps } from '../internal/field'
import { onFormReset } from '../internal/form-reset'
import SLabel from './SLabel.vue'
import SDescription from './SDescription.vue'
import SFieldError from './SFieldError.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<TextControlProps & {
  name?: string
  placeholder?: string
  clearLabel?: string
  clearable?: boolean
  readonly?: boolean
}>(), { clearLabel: 'Clear search', clearable: true })
const value = defineModel<string>()
const emit = defineEmits<{ search: [query: string]; clear: [] }>()
const initial = value.value
const input = useTemplateRef<HTMLInputElement>('input')
const { id, hintId, errorId, disabled, required, invalid, controlAttrs } = useTextControl(props, 'sy-search')

function clear() {
  if (!value.value || props.readonly || disabled.value) return
  input.value?.focus()
  value.value = ''
  emit('clear')
}

function keydown(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229) return
  if (event.key === 'Enter') emit('search', value.value ?? '')
  if (event.key === 'Escape' && props.clearable && value.value && !props.readonly && !disabled.value) {
    event.preventDefault()
    event.stopPropagation()
    clear()
  }
}

onFormReset(() => input.value, () => { value.value = initial })
</script>

<template>
  <div class="sy-field" :data-invalid="invalid">
    <SLabel v-if="label" :for="id">{{ label }}</SLabel>
    <div class="sy-input-group sy-search">
      <div v-if="$slots.start" class="sy-input-group__affix"><slot name="start" /></div>
      <div class="sy-input-group__control">
        <input
          ref="input"
          v-bind="controlAttrs()"
          :id="id"
          v-model="value"
          :defaultValue.prop="initial ?? ''"
          type="search"
          class="sy-field__control"
          data-sy-focus-target
          :name="name"
          :placeholder="placeholder"
          :readonly="readonly"
          :disabled="disabled"
          :required="required"
          @keydown="keydown"
        />
      </div>
      <button
        v-if="clearable && !readonly"
        type="button"
        class="sy-field-action sy-search__clear"
        :aria-label="clearLabel"
        :aria-hidden="!value || undefined"
        :data-hidden="!value || undefined"
        :disabled="disabled || !value"
        @click="clear"
      >×</button>
    </div>
    <SDescription v-if="description" :id="hintId">{{ description }}</SDescription>
    <SFieldError v-if="error" :id="errorId">{{ error }}</SFieldError>
  </div>
</template>
