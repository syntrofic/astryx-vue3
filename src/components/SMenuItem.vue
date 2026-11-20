<script setup lang="ts">
import { DropdownMenuItem } from 'reka-ui'

defineProps<{ disabled?: boolean; textValue?: string; tone?: 'neutral' | 'danger'; asChild?: boolean }>()
const emit = defineEmits<{ select: [event: Event] }>()
</script>

<template>
  <DropdownMenuItem
    class="sy-menu__item"
    :data-tone="tone"
    :disabled="disabled"
    :text-value="textValue"
    :as-child="asChild"
    @select="emit('select', $event)"
  ><slot /></DropdownMenuItem>
</template>
