<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { computed, ref } from 'vue'
import { SBadge, SButton, SStack, SStatusDot, STabs, useToast } from '../../../src'
import type { AnnotationTone, TabItem } from '../../../src'

const props = defineProps<{ example: string }>()
function entries(...labels: string[]): TabItem[] {
  return labels.map(label => ({ value: label.toLowerCase().replaceAll(' ', '-'), label }))
}
const defaults = entries('Home', 'Projects', 'Settings')
const overview = entries('Overview', 'Activity')
const configurations: Record<string, { tabs: TabItem[]; start?: string; more?: TabItem[] }> = {
  TabShowcase: { tabs: entries('Inbox') },
  TabWithSelectedIcon: { tabs: entries('Favorites', 'Recent') },
  TabListTabsWithActions: { tabs: [{ value: 'all', label: 'All items' }, ...entries('Active', 'Archived')] },
  TabListTabsWithBadge: { tabs: entries('Inbox', 'Sent', 'Drafts') },
  TabListTabsWithIcons: { tabs: [
    { value: 'home', label: 'Home', icon: 'template:16-solid:home' },
    { value: 'settings', label: 'Settings', icon: 'template:16-solid:cog-6-tooth' },
  ] },
  TabListTabsWithMenu: { tabs: defaults.slice(0, 2), more: entries('Analytics', 'Reports', 'Billing') },
  TabListTabsWithStatusDot: { tabs: entries('Production', 'Staging', 'Development') },
  TabMenuBasic: { tabs: overview, more: entries('Settings', 'Billing') },
  TabMenuShowcase: { tabs: overview, start: 'settings', more: entries('Settings', 'Integrations', 'Billing') },
}
const configuration = computed(() => configurations[props.example] ?? { tabs: defaults })
const tabs = computed(() => configuration.value.tabs)
const more = computed(() => configuration.value.more && { label: 'More', options: configuration.value.more })
const selection = ref(configuration.value.start ?? tabs.value[0].value)
const fill = computed(() => props.example === 'TabListTabsFillLayout')
const actions = computed(() => props.example === 'TabListTabsWithActions')
const star = computed(() => props.example === 'TabWithSelectedIcon')
const status = computed(() => props.example === 'TabListTabsWithStatusDot')
const badges = computed<Record<string, { label: string; tone: AnnotationTone }>>(() => props.example === 'TabShowcase'
  ? { inbox: { label: '3', tone: 'info' } }
  : props.example === 'TabListTabsWithBadge'
    ? { inbox: { label: '5', tone: 'danger' }, drafts: { label: '2', tone: 'neutral' } } : {})
const toast = useToast()
</script>

<template>
  <STabs v-model="selection" :tabs="tabs" label="Tabs" :overflow="more"
    :size="actions ? 'lg' : 'md'" :divider="fill || actions" :layout="fill ? 'fill' : 'fit'"
    :style="fill ? { width: 'min(500px, 100%)' } : undefined">
    <template v-if="star" #tab="{ tab, active }">
      <svg v-if="tab.value === 'favorites'" class="sy-tabs__icon" width="16" height="16" viewBox="0 0 16 16"
        :fill="active ? 'currentColor' : 'none'" :stroke="active ? 'none' : 'currentColor'" aria-hidden="true">
        <path d="m8 1.5 2 4.1 4.5.7-3.3 3.2.8 4.5-4-2.1L4 14l.8-4.5-3.3-3.2 4.5-.7L8 1.5Z" />
      </svg>
      <span class="sy-tabs__label">{{ tab.label }}</span>
    </template>
    <template #tab-end="{ tab }">
      <SBadge v-if="badges[tab.value]" v-bind="badges[tab.value]" />
      <SStatusDot v-else-if="status && tab.value === 'production'" tone="success" label="Healthy" />
      <SStatusDot v-else-if="status && tab.value === 'staging'" tone="warning" label="Degraded" />
    </template>
    <template v-if="actions" #actions>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-1)" v-align="center">
        <SButton label="Filter" icon="filter" variant="ghost" size="lg" icon-only
          @click="toast({ body: 'Demo: filters would open here' })" />
        <SButton label="New item" icon="plus" size="lg" @click="toast({ body: 'Demo: a new item form would open here' })" />
      </SStack>
    </template>
  </STabs>
</template>
