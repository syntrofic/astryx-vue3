<script setup lang="ts">
import { TooltipContent, TooltipProvider, TooltipRoot, TooltipTrigger } from 'reka-ui'

withDefaults(defineProps<{
  text?: string
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
  delay?: number
  disabled?: boolean
  defaultOpen?: boolean
}>(), { side: 'top', align: 'center', delay: 340 })
const open = defineModel<boolean>('open')
</script>

<template>
  <TooltipProvider :delay-duration="delay">
    <TooltipRoot :open="open" :default-open="defaultOpen" :disabled="disabled" @update:open="open = $event">
      <TooltipTrigger as-child><slot name="trigger" /></TooltipTrigger>
      <TooltipContent class="sy-tooltip" :side="side" :align="align" :side-offset="6" :collision-padding="10">
        <slot>{{ text }}</slot>
      </TooltipContent>
    </TooltipRoot>
  </TooltipProvider>
</template>
