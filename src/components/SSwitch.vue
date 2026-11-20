<script setup lang="ts">
defineOptions({ inheritAttrs: false })

const checked = defineModel<boolean>()
</script>

<template>
  <label class="sy-choice">
    <input v-bind="$attrs" v-model="checked" class="sy-choice__input" type="checkbox" role="switch" />
    <span class="sy-switch__track" aria-hidden="true" />
    <span v-if="$slots.default" class="sy-choice__label"><slot /></span>
  </label>
</template>
