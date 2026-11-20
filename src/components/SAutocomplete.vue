<script setup lang="ts">
import { computed } from 'vue'
import { AutocompleteAnchor, AutocompleteInput, AutocompleteRoot, ComboboxCancel, useFilter } from 'reka-ui'
import type { SelectOption } from '../types'
import { useTextControl, type TextControlProps } from '../internal/field'
import SCandidates from '../internal/SCandidates.vue'
import SLabel from './SLabel.vue'
import SDescription from './SDescription.vue'
import SFieldError from './SFieldError.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<TextControlProps & {
  options: readonly SelectOption[]
  placeholder?: string
  name?: string
  remote?: boolean
  loading?: boolean
  loadingText?: string
  emptyText?: string
  clearable?: boolean
  clearLabel?: string
}>(), { loadingText: 'Loading', emptyText: 'No results', clearLabel: 'Clear' })
const text = defineModel<string>()
const open = defineModel<boolean>('open')
const emit = defineEmits<{ select: [option: SelectOption] }>()
const { id, hintId, errorId, required, disabled, controlAttrs } = useTextControl(props, 'sy-autocomplete')
const { contains } = useFilter({ sensitivity: 'base' })
const result = computed(() => props.remote || !text.value
  ? props.options : props.options.filter(option => contains(option.label, text.value ?? '')))
</script>

<template>
  <div class="sy-field">
    <SLabel v-if="label" :for="id">{{ label }}</SLabel>
    <AutocompleteRoot
      :model-value="text"
      :open="open"
      :disabled="disabled"
      :required="required"
      :name="name"
      ignore-filter
      open-on-click
      @update:model-value="text = $event"
      @update:open="open = $event"
    >
      <AutocompleteAnchor class="sy-combo">
        <AutocompleteInput
          v-bind="controlAttrs()"
          :id="id"
          :placeholder="placeholder"
          class="sy-field__control"
          data-sy-focus-target
        />
        <ComboboxCancel
          v-if="clearable"
          type="button"
          class="sy-combo__action"
          :aria-label="clearLabel"
          :data-hidden="!text || undefined"
        >×</ComboboxCancel>
      </AutocompleteAnchor>
      <SCandidates :options="result" :loading="loading" :loading-text="loadingText" :empty-text="emptyText" use-label-for-value @select="emit('select', $event)" />
    </AutocompleteRoot>
    <SDescription v-if="description" :id="hintId">{{ description }}</SDescription>
    <SFieldError v-if="error" :id="errorId">{{ error }}</SFieldError>
  </div>
</template>
