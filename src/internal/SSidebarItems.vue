<script setup lang="ts">
import { ref, useId } from 'vue'
import SNavigationLink from './SNavigationLink.vue'
import type { NavigationItem } from './shell-layout'

defineProps<{
  items: readonly NavigationItem[]
  rail: boolean
  isCurrent: (item: NavigationItem) => boolean
  expandLabel: string
}>()
defineSlots<{
  default?: (scope: { item: NavigationItem; rail: boolean }) => unknown
  rail?: (scope: { item: NavigationItem }) => unknown
}>()
const emit = defineEmits<{ activate: [item: NavigationItem, event: MouseEvent] }>()
const expanded = ref<Record<string, boolean>>({})
const id = useId()
</script>

<template>
  <ul class="sy-sidebar__list">
    <li v-for="(item, index) in items" :key="item.id">
      <div class="sy-sidebar__row">
        <SNavigationLink
          :item="item" :current="isCurrent(item)" :compact="rail"
          @activate="(entry, event) => emit('activate', entry, event)"
        >
          <span class="sy-sidebar__name"><slot :item="item" :rail="rail">{{ item.label }}</slot></span>
          <span class="sy-sidebar__short" aria-hidden="true"><slot name="rail" :item="item">{{ item.shortLabel ?? Array.from(item.label)[0] }}</slot></span>
        </SNavigationLink>
        <button
          v-if="item.children?.length && !rail" class="sy-sidebar__expand" type="button"
          :aria-label="`${expandLabel} ${item.label}`" :aria-expanded="!!expanded[item.id]"
          :aria-controls="`${id}-${index}`" @click="expanded[item.id] = !expanded[item.id]"
        ><span aria-hidden="true" /></button>
      </div>
      <div
        v-if="item.children?.length" :id="`${id}-${index}`" class="sy-sidebar__reveal sy-sidebar__reveal--nested"
        :data-open="(expanded[item.id] && !rail) || undefined" :inert="!expanded[item.id] || rail" :aria-hidden="(!expanded[item.id] || rail) || undefined"
      >
        <div class="sy-sidebar__reveal-inner">
          <SSidebarItems
            :items="item.children" :rail="rail" :is-current="isCurrent" :expand-label="expandLabel"
            @activate="(entry, event) => emit('activate', entry, event)"
          >
            <template #default="scope"><slot v-bind="scope">{{ scope.item.label }}</slot></template>
          </SSidebarItems>
        </div>
      </div>
    </li>
  </ul>
</template>
