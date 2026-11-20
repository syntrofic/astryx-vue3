<script setup lang="ts">
import { computed, inject, provide } from 'vue'
import { PopoverContent, PopoverRoot, PopoverTrigger } from 'reka-ui'
import { dialogContainer } from '../internal/dialog-container'
import { openState, OverlayTriggerStateContext } from '../rac/state'

withDefaults(defineProps<{
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
  modal?: boolean
}>(), { side: 'bottom', align: 'start' })
const open = defineModel<boolean>('open')
const container = inject(dialogContainer, null)
provide(OverlayTriggerStateContext, openState(computed(() => Boolean(open.value)), next => { open.value = next }))
</script>

<template>
  <PopoverRoot :open="open" :modal="modal" @update:open="open = $event">
    <PopoverTrigger as-child><slot name="trigger" /></PopoverTrigger>
    <Teleport :to="container ?? 'body'" :disabled="!container">
      <PopoverContent
        class="sy-floating-panel sy-popover"
        :side="side"
        :align="align"
        :side-offset="6"
        :collision-padding="12"
        :update-position-strategy="container ? 'always' : 'optimized'"
        @escape-key-down.prevent="open = false"
      ><slot :close="() => { open = false }" /></PopoverContent>
    </Teleport>
  </PopoverRoot>
</template>
