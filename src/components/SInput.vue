<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { useTextControl, type TextControlProps } from '../internal/field'
import { onFormReset } from '../internal/form-reset'
import SLabel from './SLabel.vue'
import SDescription from './SDescription.vue'
import SFieldError from './SFieldError.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<TextControlProps & {
  type?: 'text' | 'email' | 'password' | 'search' | 'tel' | 'url'
}>(), { type: 'text' })

const model = defineModel<string>()
const initialValue = model.value
const input = useTemplateRef<HTMLInputElement>('input')
const { id, hintId, errorId, disabled, required, invalid, controlAttrs } = useTextControl(props, 'sy-input')
onFormReset(() => input.value, () => { model.value = initialValue })
defineExpose({ input, focus: () => input.value?.focus() })
</script>

<template>
  <div class="sy-field" :data-invalid="invalid">
    <SLabel v-if="label" :for="id">{{ label }}</SLabel>
    <input
      ref="input"
      v-bind="controlAttrs()"
      :id="id"
      v-model="model"
      :defaultValue.prop="initialValue ?? ''"
      class="sy-field__control"
      data-sy-focus-target
      :type="type"
      :disabled="disabled"
      :required="required"
    />
    <SDescription v-if="description" :id="hintId">{{ description }}</SDescription>
    <SFieldError v-if="error" :id="errorId">{{ error }}</SFieldError>
  </div>
</template>
