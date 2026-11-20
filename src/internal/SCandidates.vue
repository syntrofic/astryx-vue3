<script setup lang="ts">
import { computed } from 'vue'
import { ComboboxContent, ComboboxGroup, ComboboxItem, ComboboxLabel, ComboboxViewport } from 'reka-ui'
import { groupOptions } from './collection'
import type { SelectOption } from '../types'
import SEmptyState from '../components/SEmptyState.vue'

const props = defineProps<{
  options: readonly SelectOption[]
  loading?: boolean
  loadingText: string
  emptyText: string
  useLabelForValue?: boolean
}>()
const groups = computed(() => groupOptions(props.options))
const emit = defineEmits<{ select: [option: SelectOption] }>()
</script>

<template>
  <ComboboxContent
    class="sy-floating-panel sy-candidates"
    position="popper"
    :side-offset="6"
    :collision-padding="10"
    :aria-busy="loading || undefined"
  >
    <ComboboxViewport>
      <SEmptyState v-if="loading" role="status" :title="loadingText" />
      <SEmptyState v-else-if="!options.length" role="status" :title="emptyText" />
      <ComboboxGroup v-for="([heading, items], index) in groups" v-else :key="heading ?? index" class="sy-collection__section">
        <ComboboxLabel v-if="heading" class="sy-collection-header">{{ heading }}</ComboboxLabel>
        <ComboboxItem
          v-for="option in items"
          :key="option.value"
          :value="useLabelForValue ? option.label : option.value"
          :disabled="option.disabled"
          class="sy-collection__option"
          @select="emit('select', option)"
        ><span>{{ option.label }}</span><span class="sy-collection__mark" aria-hidden="true"></span></ComboboxItem>
      </ComboboxGroup>
    </ComboboxViewport>
  </ComboboxContent>
</template>
