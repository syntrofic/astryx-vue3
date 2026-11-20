<script setup lang="ts">
import { useChoice } from '../internal/choice-group'

defineOptions({ inheritAttrs: false })

const props = defineProps<{ indeterminate?: boolean; value?: string | number; name?: string }>()
const model = defineModel<boolean>()
const { input, checked, name, defaultChecked } = useChoice('checkbox', props, model)
</script>

<template>
  <label class="sy-choice">
    <input
      ref="input"
      v-bind="$attrs"
      v-model="checked"
      class="sy-choice__input"
      type="checkbox"
      :name="name"
      :value="value ?? 'on'"
      :defaultChecked.prop="defaultChecked"
      :indeterminate.prop="indeterminate"
    />
    <span class="sy-checkbox__box" aria-hidden="true" />
    <span v-if="$slots.default" class="sy-choice__label"><slot /></span>
  </label>
</template>
