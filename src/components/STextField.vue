<script setup lang="ts">
import { computed, provide, useId, useSlots } from 'vue'
import { fieldContext, joinIds } from '../internal/field'
import SLabel from './SLabel.vue'
import SDescription from './SDescription.vue'
import SFieldError from './SFieldError.vue'

const props = defineProps<{
  id?: string
  label?: string
  description?: string
  error?: string
  disabled?: boolean
  required?: boolean
}>()
const slots = useSlots()
const unique = `sy-text-field-${useId()}`
const hintId = `${unique}-hint`
const errorId = `${unique}-error`
const id = computed(() => props.id ?? unique)
const invalid = computed(() => Boolean(props.error || slots.error))
const describedBy = computed(() => joinIds(
  (props.description || slots.description) && hintId,
  invalid.value && errorId,
))
provide(fieldContext, {
  id, describedBy, invalid,
  disabled: computed(() => Boolean(props.disabled)),
  required: computed(() => Boolean(props.required)),
})
</script>

<template>
  <div class="sy-field" :data-invalid="invalid">
    <SLabel v-if="label || $slots.label" :for="id"><slot name="label">{{ label }}</slot></SLabel>
    <slot :id="id" :described-by="describedBy" :invalid="invalid" :required="required" :disabled="disabled" />
    <SDescription v-if="description || $slots.description" :id="hintId">
      <slot name="description">{{ description }}</slot>
    </SDescription>
    <SFieldError v-if="invalid" :id="errorId"><slot name="error">{{ error }}</slot></SFieldError>
  </div>
</template>
