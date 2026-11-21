<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { useTextControl, type TextControlProps } from '../internal/field'
import { onFormReset } from '../internal/form-reset'
import SLabel from './SLabel.vue'
import SDescription from './SDescription.vue'
import SFieldError from './SFieldError.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<TextControlProps & {
  rows?: number
  maxRows?: number
  autoGrow?: boolean
  resize?: 'none' | 'vertical' | 'both'
}>(), { rows: 3, resize: 'vertical' })
const model = defineModel<string>()
const initialValue = model.value
const input = useTemplateRef<HTMLTextAreaElement>('input')
const { id, hintId, errorId, disabled, required, invalid, controlAttrs } = useTextControl(props, 'sy-textarea')
let observer: ResizeObserver | undefined
let resizeFrame = 0
let lastWidth = 0

function fit() {
  const area = input.value
  if (!area) return
  area.style.removeProperty('height')
  if (!props.autoGrow || !area.clientWidth) return
  const style = getComputedStyle(area)
  const naturalHeight = area.offsetHeight
  const border = area.offsetHeight - area.clientHeight
  const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom)
  const lineHeight = parseFloat(style.lineHeight)
  const limit = props.maxRows && Number.isFinite(lineHeight)
    ? Math.max(props.maxRows, props.rows) * lineHeight + padding + border
    : Infinity
  area.style.height = `${Math.max(naturalHeight, Math.min(area.scrollHeight + border, limit))}px`
}

watch([model, () => props.rows, () => props.maxRows, () => props.autoGrow], fit, { flush: 'post' })
onMounted(() => {
  const area = input.value
  if (area && typeof ResizeObserver === 'function') {
    lastWidth = area.clientWidth
    observer = new ResizeObserver(() => {
      if (area.clientWidth === lastWidth || resizeFrame) return
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0
        lastWidth = area.clientWidth
        fit()
      })
    })
    observer.observe(area)
  }
  fit()
})
onBeforeUnmount(() => {
  observer?.disconnect()
  cancelAnimationFrame(resizeFrame)
})
onFormReset(() => input.value, () => { model.value = initialValue })
defineExpose({ input, focus: () => input.value?.focus() })
</script>

<template>
  <div class="sy-field" :data-invalid="invalid">
    <SLabel v-if="label" :for="id">{{ label }}</SLabel>
    <textarea
      ref="input"
      v-bind="controlAttrs()"
      :id="id"
      v-model="model"
      :defaultValue.prop="initialValue ?? ''"
      class="sy-field__control sy-textarea"
      data-sy-focus-target
      :data-resize="autoGrow ? 'none' : resize"
      :rows="rows"
      :disabled="disabled"
      :required="required"
    ></textarea>
    <SDescription v-if="description" :id="hintId">{{ description }}</SDescription>
    <SFieldError v-if="error" :id="errorId">{{ error }}</SFieldError>
  </div>
</template>
