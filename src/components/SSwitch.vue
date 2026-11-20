<script setup lang="ts">
import { useChoice } from '../internal/choice-group'

defineOptions({ inheritAttrs: false })

const props = defineProps<{ value?: string | number; name?: string }>()
const model = defineModel<boolean>()
const { input, checked, name, defaultChecked } = useChoice('switch', props, model)
</script>

<template>
  <label class="sy-choice">
    <input
      ref="input"
      v-bind="$attrs"
      v-model="checked"
      class="sy-choice__input"
      type="checkbox"
      role="switch"
      :name="name"
      :value="value ?? 'on'"
      :defaultChecked.prop="defaultChecked"
    />
    <span class="sy-switch__track" aria-hidden="true" />
    <span v-if="$slots.default" class="sy-choice__label"><slot /></span>
  </label>
</template>
