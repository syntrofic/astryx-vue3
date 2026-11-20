<script setup lang="ts">
import { Toggle } from 'reka-ui'

defineProps<{ disabled?: boolean; label?: string }>()
const selected = defineModel<boolean>()
</script>

<template>
  <Toggle
    class="sy-toggle"
    :model-value="selected ?? false"
    :disabled="disabled"
    :aria-label="label"
    @update:model-value="selected = $event"
  ><slot /></Toggle>
</template>
