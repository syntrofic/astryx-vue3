<script setup lang="ts">
import { ToolbarButton, ToolbarRoot, ToolbarSeparator } from 'reka-ui'
import type { ToolbarItem } from '../types'
import SButton from './SButton.vue'

withDefaults(defineProps<{
  label: string
  items: readonly ToolbarItem[]
  orientation?: 'horizontal' | 'vertical'
  direction?: 'ltr' | 'rtl'
  disabled?: boolean
  loop?: boolean
}>(), { orientation: 'horizontal', loop: true })

const emit = defineEmits<{ action: [key: string, event: MouseEvent] }>()
</script>

<template>
  <ToolbarRoot
    class="sy-toolbar"
    :data-orientation="orientation"
    :orientation="orientation"
    :dir="direction"
    :aria-label="label"
    :loop="loop"
  >
    <template v-for="item in items" :key="item.id">
      <ToolbarSeparator v-if="item.separator" class="sy-toolbar__separator" />
      <ToolbarButton v-else as-child :disabled="disabled || item.disabled">
        <SButton :variant="item.variant ?? 'ghost'" size="sm" :disabled="disabled || item.disabled" @click="emit('action', item.id, $event)">
          <slot name="item" :item="item">{{ item.label }}</slot>
        </SButton>
      </ToolbarButton>
    </template>
  </ToolbarRoot>
</template>
