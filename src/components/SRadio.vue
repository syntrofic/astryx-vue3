<script setup lang="ts">
import { computed, inject, useTemplateRef } from 'vue'
import { radioGroup } from '../internal/choice-group'
import { onFormReset } from '../internal/form-reset'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ value: string; name?: string; required?: boolean }>()
const local = defineModel<boolean>()
const initiallyChecked = Boolean(local.value)
const context = inject(radioGroup, null)
const input = useTemplateRef<HTMLInputElement>('input')
const checked = computed(() => context ? context.value.value === props.value : Boolean(local.value))
const defaultChecked = computed(() => context ? context.initial === props.value : initiallyChecked)
const name = computed(() => context?.name.value ?? props.name)
const required = computed(() => props.required || context?.required.value || undefined)
function choose(event: Event) {
  if (!(event.target as HTMLInputElement).checked) return
  if (context) context.value.value = props.value
  else local.value = true
}
onFormReset(() => input.value, () => {
  if (!context) local.value = initiallyChecked
})
</script>

<template>
  <label class="sy-choice">
    <input
      ref="input"
      v-bind="$attrs"
      class="sy-choice__input"
      type="radio"
      :value="value"
      :checked="checked"
      :defaultChecked.prop="defaultChecked"
      :name="name"
      :required="required"
      @change="choose"
    />
    <span class="sy-radio__ring" aria-hidden="true" />
    <span v-if="$slots.default" class="sy-choice__label"><slot /></span>
  </label>
</template>
