<script setup lang="ts">
defineOptions({ inheritAttrs: false })

defineProps<{ indeterminate?: boolean }>()
const checked = defineModel<boolean>()
</script>

<template>
  <label class="sy-choice">
    <input v-bind="$attrs" v-model="checked" class="sy-choice__input" type="checkbox" :indeterminate.prop="indeterminate" />
    <span class="sy-checkbox__box" aria-hidden="true" />
    <span v-if="$slots.default" class="sy-choice__label"><slot /></span>
  </label>
</template>
