<script setup lang="ts">
import { computed } from 'vue'
import type { SelectOption } from '../types'
import { useTranslator } from '../rac/locale'
import SBadge from './SBadge.vue'
import SSelect from './SSelect.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  options: readonly SelectOption[]
  triggerDisplay?: 'count' | 'labels' | 'badges'
  maxBadges?: number
  formatValue?: (items: { value: string; label: string }[]) => string
  indicatorPosition?: 'start' | 'end'
  hasSearch?: boolean
  hasSelectAll?: boolean
  hasCreate?: boolean
  searchPlaceholder?: string
}>(), { triggerDisplay: 'count', maxBadges: 3, indicatorPosition: 'start' })
const model = defineModel<string[]>()
const emit = defineEmits<{ change: [value: string[], details?: { type: 'create'; query: string }] }>()
const translate = useTranslator({ 'multiSelector.selectedCount': '{count} selected' })
const labels = computed(() => new Map(props.options.map(option => [option.value, option.label])))
const selectedItems = computed(() => (model.value ?? []).map(value => ({ value, label: labels.value.get(value) ?? value })))
const badges = computed(() => selectedItems.value.slice(0, Math.max(0, Math.trunc(props.maxBadges))))
const hiddenBadgeCount = computed(() => selectedItems.value.length - badges.value.length)
const triggerText = computed(() => {
  const items = selectedItems.value
  if (!items.length) return ''
  if (props.formatValue) return props.formatValue(items)
  if (props.triggerDisplay === 'count') return translate('multiSelector.selectedCount', { count: items.length })
  return [...items.slice(0, 3).map(item => item.label), ...(items.length > 3 ? ['+' + (items.length - 3)] : [])].join(', ')
})

function select(values: string[]) {
  model.value = values
  emit('change', values)
}

function create(query: string) {
  const values = [...(model.value ?? []), query]
  model.value = values
  emit('change', values, { type: 'create', query })
}
</script>

<template>
  <SSelect v-bind="$attrs" :model-value="model" :options="options" multiple
    :indicator-position="indicatorPosition"
    :searchable="hasSearch || undefined" :select-all="hasSelectAll || undefined"
    :creatable="hasCreate || undefined" :search-placeholder="searchPlaceholder"
    @update:model-value="select($event ?? [])" @create="create">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
    <template v-if="!$slots.value" #value="{ text }">
      <span v-if="!selectedItems.length">{{ text }}</span>
      <span v-else-if="triggerDisplay === 'badges'" class="sy-multi-selector__badges">
        <SBadge v-for="item in badges" :key="item.value" :label="item.label" />
        <span v-if="hiddenBadgeCount" class="sy-multi-selector__overflow">+{{ hiddenBadgeCount }}</span>
      </span>
      <span v-else>{{ triggerText }}</span>
    </template>
  </SSelect>
</template>
