<script setup lang="ts" generic="Multiple extends boolean = false">
import { ToggleGroupItem, ToggleGroupRoot } from 'reka-ui'
import type { ToggleItem } from '../types'

const props = withDefaults(defineProps<{
  items: readonly ToggleItem[]
  label: string
  multiple?: Multiple & boolean
  orientation?: 'horizontal' | 'vertical'
  direction?: 'ltr' | 'rtl'
  disabled?: boolean
  loop?: boolean
}>(), { orientation: 'horizontal', loop: true })

type Selection = Multiple extends true ? string[] : string
const selected = defineModel<Selection>()
function update(value: unknown) {
  const normalized = props.multiple
    ? Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
    : typeof value === 'string' ? value : undefined
  selected.value = normalized as Selection | undefined
}
</script>

<template>
  <ToggleGroupRoot
    class="sy-toggle-group"
    :data-orientation="orientation"
    :aria-label="label"
    :type="multiple ? 'multiple' : 'single'"
    :model-value="selected"
    :orientation="orientation"
    :dir="direction"
    :disabled="disabled"
    :loop="loop"
    @update:model-value="update"
  >
    <ToggleGroupItem v-for="item in items" :key="item.value" :value="item.value" :disabled="item.disabled" class="sy-toggle">
      <slot name="item" :item="item">{{ item.label }}</slot>
    </ToggleGroupItem>
  </ToggleGroupRoot>
</template>
