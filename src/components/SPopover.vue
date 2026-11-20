<script setup lang="ts">
import { PopoverContent, PopoverRoot, PopoverTrigger } from 'reka-ui'

withDefaults(defineProps<{
  label?: string
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
  modal?: boolean
}>(), { side: 'bottom', align: 'start' })
const open = defineModel<boolean>('open')
</script>

<template>
  <PopoverRoot :open="open" :modal="modal" @update:open="open = $event">
    <PopoverTrigger as-child><slot name="trigger" /></PopoverTrigger>
    <PopoverContent
      class="sy-floating-panel sy-popover"
      :side="side"
      :align="align"
      :aria-label="label"
      :side-offset="6"
      :collision-padding="12"
      @escape-key-down.prevent="open = false"
    ><slot :close="() => { open = false }" /></PopoverContent>
  </PopoverRoot>
</template>
