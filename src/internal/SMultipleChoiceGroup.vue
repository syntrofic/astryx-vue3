<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, useTemplateRef, watchPostEffect } from 'vue'
import SFieldset from '../components/SFieldset.vue'
import { checkboxGroup, switchGroup } from './choice-group'
import { onFormReset } from './form-reset'

const props = withDefaults(defineProps<{
  kind: 'checkbox' | 'switch'
  name?: string
  label?: string
  description?: string
  error?: string
  disabled?: boolean
  required?: boolean
  requiredMessage?: string
  orientation?: 'horizontal' | 'vertical'
}>(), { orientation: 'vertical', requiredMessage: 'Select at least one option.' })
const model = defineModel<readonly string[]>({ default: () => [] })
const initial = [...model.value]
const group = useTemplateRef<InstanceType<typeof SFieldset>>('group')
provide(props.kind === 'checkbox' ? checkboxGroup : switchGroup, {
  value: model, initial, name: computed(() => props.name),
})

let validityInput: HTMLInputElement | undefined
let observer: MutationObserver | undefined

function fieldset() {
  return (group.value?.$el as HTMLFieldSetElement | undefined) ?? null
}

function syncValidity() {
  const inputs = Array.from(fieldset()?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]') ?? [])
    .filter(input => !input.matches(':disabled') && input.closest('.sy-fieldset') === fieldset())
  const first = props.required ? inputs[0] : undefined
  if (validityInput && validityInput !== first) validityInput.setCustomValidity('')
  validityInput = first
  if (!first) return
  const hasSelection = inputs.some(input => input.checked)
  first.setCustomValidity(hasSelection ? '' : props.requiredMessage)
}

watchPostEffect(() => {
  void model.value
  syncValidity()
})
onMounted(() => {
  if (!fieldset() || typeof MutationObserver !== 'function') return
  observer = new MutationObserver(syncValidity)
  observer.observe(fieldset()!, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled'] })
})
onBeforeUnmount(() => {
  observer?.disconnect()
  validityInput?.setCustomValidity('')
})
onFormReset(fieldset, () => {
  model.value = [...initial]
})
</script>

<template>
  <SFieldset
    ref="group"
    class="sy-choice-group"
    :data-orientation="orientation"
    :legend="label"
    :description="description"
    :error="error"
    :disabled="disabled"
  >
    <slot />
  </SFieldset>
</template>
