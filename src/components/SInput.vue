<script setup lang="ts">
import { useId } from 'vue'

defineOptions({ inheritAttrs: false })

withDefaults(defineProps<{
  id?: string
  type?: 'text' | 'email' | 'password' | 'search' | 'tel' | 'url'
  label?: string
  description?: string
  error?: string
  disabled?: boolean
  required?: boolean
}>(), { type: 'text' })

const model = defineModel<string>()
const fieldId = `sy-input-${useId()}`

function describedBy(...ids: unknown[]) {
  return ids.filter(Boolean).join(' ') || undefined
}
</script>

<template>
  <div class="sy-field" :data-invalid="Boolean(error)">
    <label v-if="label" class="sy-field__label" :for="id ?? fieldId">{{ label }}</label>
    <input
      v-bind="error ? { ...$attrs, 'aria-invalid': true } : $attrs"
      :id="id ?? fieldId"
      v-model="model"
      class="sy-field__control"
      data-sy-focus-target
      :type="type"
      :disabled="disabled"
      :required="required"
      :aria-describedby="describedBy(
        $attrs['aria-describedby'],
        description && `${fieldId}-description`,
        error && `${fieldId}-error`,
      )"
    />
    <p v-if="description" :id="`${fieldId}-description`" class="sy-field__hint">{{ description }}</p>
    <p v-if="error" :id="`${fieldId}-error`" class="sy-field__error">{{ error }}</p>
  </div>
</template>
