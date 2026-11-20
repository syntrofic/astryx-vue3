<script setup lang="ts">
import type { MenuEntry } from '../types'
import SMenu from './SMenu.vue'
import SButton from './SButton.vue'
import SMenuItems from '../internal/SMenuItems.vue'

defineProps<{
  label: string
  items: readonly MenuEntry[]
  direction?: 'ltr' | 'rtl'
  disabled?: boolean
}>()
const open = defineModel<boolean>('open')
const selected = defineModel<readonly string[]>({ default: () => [] })
const emit = defineEmits<{ action: [id: string] }>()
</script>

<template>
  <SMenu v-model:open="open" :menu-label="label" :direction="direction" :disabled="disabled">
    <template #trigger><slot name="trigger"><SButton variant="secondary">{{ label }}</SButton></slot></template>
    <SMenuItems :items="items" :selected="selected" @action="emit('action', $event)" @change="selected = $event" />
  </SMenu>
</template>
