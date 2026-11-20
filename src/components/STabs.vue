<script setup lang="ts">
import { computed } from 'vue'
import { TabsContent, TabsIndicator, TabsList, TabsRoot, TabsTrigger } from 'reka-ui'
import type { TabItem } from '../types'

const props = withDefaults(defineProps<{
  tabs: readonly TabItem[]
  label: string
  defaultValue?: string
  orientation?: 'horizontal' | 'vertical'
  activation?: 'automatic' | 'manual'
  direction?: 'ltr' | 'rtl'
  lazy?: boolean
  loop?: boolean
}>(), { orientation: 'horizontal', activation: 'automatic', lazy: true, loop: true })

const model = defineModel<string>()
const active = computed(() => {
  const desired = model.value ?? props.defaultValue
  return props.tabs.find(tab => tab.value === desired && !tab.disabled)?.value
    ?? props.tabs.find(tab => !tab.disabled)?.value
})
</script>

<template>
  <TabsRoot
    class="sy-tabs"
    :model-value="active"
    :orientation="orientation"
    :activation-mode="activation"
    :dir="direction"
    :unmount-on-hide="lazy"
    @update:model-value="model = String($event)"
  >
    <TabsList class="sy-tabs__list" :aria-label="label" :loop="loop">
      <TabsIndicator class="sy-tabs__indicator" aria-hidden="true" />
      <TabsTrigger v-for="tab in tabs" :key="tab.value" class="sy-tabs__trigger" :value="tab.value" :disabled="tab.disabled">
        <slot name="tab" :tab="tab">{{ tab.label }}</slot>
      </TabsTrigger>
    </TabsList>
    <TabsContent v-for="tab in tabs" :key="tab.value" class="sy-tabs__panel" :value="tab.value">
      <slot name="panel" :tab="tab"></slot>
    </TabsContent>
  </TabsRoot>
</template>
