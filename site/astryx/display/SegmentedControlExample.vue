<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { computed, ref } from 'vue'
import { SCenter, SIcon, SSegment } from '../../../src'

const props = defineProps<{ example: string }>()
const disabled = [{ value: 'hourly', label: 'Hourly' }, { value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly', disabled: true }]
const range = [{ value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }]
const views = [{ value: 'grid', label: 'Grid' }, { value: 'list', label: 'List' }, { value: 'table', label: 'Table' }]
const itemViews = [{ value: 'board', label: 'Board' }, { value: 'list', label: 'List' }, { value: 'timeline', label: 'Timeline' }]
const iconViews = [
  { ...itemViews[0], icon: 'template:view-columns' },
  { ...itemViews[1], icon: 'menu' },
  { ...itemViews[2], icon: 'calendar' },
  { value: 'chart', label: 'Chart', icon: 'template:arrows-up-down', disabled: true },
]
const fill = computed(() => props.example === 'SegmentedControlFillLayout')
const disabledItem = computed(() => props.example === 'SegmentedControlDisabledItem')
const iconOnly = computed(() => props.example === 'SegmentedControlIconOnly')
const customIcons = computed(() => iconOnly.value || props.example === 'SegmentedControlWithIcons')
const itemShowcase = computed(() => props.example === 'SegmentedControlItemShowcase')
const items = computed(() => fill.value ? range : disabledItem.value ? disabled : iconOnly.value ? views.slice(0, 2)
  : itemShowcase.value ? iconViews : props.example === 'SegmentedControlItemBasic' ? itemViews : views)
const selection = ref<string | null>(fill.value ? 'weekly' : items.value[0].value)
</script>

<template>
  <component :is="itemShowcase ? SCenter : 'div'" :style="fill ? { width: 'min(400px, 100%)' } : undefined">
    <SSegment v-model="selection" :items="items" :label="fill ? 'Time range' : disabledItem ? 'Data granularity' : 'View mode'"
      :full-width="fill" :size="iconOnly ? 'sm' : 'md'" :icon-only="iconOnly">
      <template v-if="customIcons" #icon="{ item }">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"
          stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <template v-if="item.value === 'grid'">
            <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" />
          </template>
          <template v-else-if="item.value === 'list'">
            <path d="M9 6h11m-11 6h11m-11 6h11" />
            <circle cx="5" cy="6" r="1" fill="currentColor" /><circle cx="5" cy="12" r="1" fill="currentColor" />
            <circle cx="5" cy="18" r="1" fill="currentColor" />
          </template>
          <template v-else>
            <rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M3 15h18M9 3v18" />
          </template>
        </svg>
      </template>
      <template v-else-if="itemShowcase" #icon="{ item }"><SIcon :name="item.icon" size="sm" /></template>
    </SSegment>
  </component>
</template>
