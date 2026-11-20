<script setup lang="ts">
import { DropdownMenuContent, DropdownMenuRoot, DropdownMenuTrigger } from 'reka-ui'

withDefaults(defineProps<{
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
  direction?: 'ltr' | 'rtl'
  modal?: boolean
  disabled?: boolean
  menuLabel?: string
}>(), { side: 'bottom', align: 'start' })
const open = defineModel<boolean>('open')
</script>

<template>
  <DropdownMenuRoot :open="open" :modal="modal" :dir="direction" @update:open="open = $event">
    <DropdownMenuTrigger as-child :disabled="disabled"><slot name="trigger" /></DropdownMenuTrigger>
    <DropdownMenuContent
      class="sy-floating-panel sy-menu"
      :side="side"
      :align="align"
      :side-offset="6"
      :collision-padding="12"
      :aria-label="menuLabel"
      loop
    ><slot /></DropdownMenuContent>
  </DropdownMenuRoot>
</template>
