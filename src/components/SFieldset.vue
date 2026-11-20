<script setup lang="ts">
import { useId } from 'vue'
import { joinIds } from '../internal/field'
import SDescription from './SDescription.vue'
import SFieldError from './SFieldError.vue'

defineOptions({ inheritAttrs: false })
defineProps<{
  legend?: string
  description?: string
  error?: string
  disabled?: boolean
}>()
const id = useId()
const hintId = `sy-fieldset-${id}-hint`
const errorId = `sy-fieldset-${id}-error`
</script>

<template>
  <fieldset
    class="sy-fieldset"
    v-bind="$attrs"
    :disabled="disabled"
    :aria-describedby="joinIds($attrs['aria-describedby'], (description || $slots.description) && hintId, error && errorId)"
  >
    <legend v-if="legend || $slots.legend" class="sy-field__label"><slot name="legend">{{ legend }}</slot></legend>
    <SDescription v-if="description || $slots.description" :id="hintId">
      <slot name="description">{{ description }}</slot>
    </SDescription>
    <div class="sy-fieldset__body"><slot /></div>
    <SFieldError v-if="error" :id="errorId">{{ error }}</SFieldError>
  </fieldset>
</template>
