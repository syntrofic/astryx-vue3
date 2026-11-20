<script setup lang="ts">
import { computed, provide, useId, useTemplateRef } from 'vue'
import { radioGroup } from '../internal/choice-group'
import { onFormReset } from '../internal/form-reset'
import SFieldset from './SFieldset.vue'
import type { ChoiceGroupProps } from '../types'

const props = withDefaults(defineProps<Omit<ChoiceGroupProps, 'requiredMessage'>>(), { orientation: 'vertical' })
const model = defineModel<string>()
const initial = model.value
const fieldset = useTemplateRef<InstanceType<typeof SFieldset>>('fieldset')
const id = `sy-radio-${useId()}`

provide(radioGroup, {
  value: model, initial,
  name: computed(() => props.name || id),
  required: computed(() => Boolean(props.required)),
})
onFormReset(() => (fieldset.value?.$el as HTMLFieldSetElement | undefined) ?? null, () => { model.value = initial })
</script>

<template>
  <SFieldset
    ref="fieldset"
    class="sy-choice-group"
    role="radiogroup"
    :aria-required="required || undefined"
    :aria-invalid="Boolean(error) || undefined"
    :data-orientation="orientation"
    :legend="label"
    :description="description"
    :error="error"
    :disabled="disabled"
  ><slot /></SFieldset>
</template>
