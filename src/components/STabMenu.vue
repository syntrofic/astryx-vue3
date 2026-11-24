<script setup lang="ts">
import { computed, inject, useAttrs } from 'vue'
import { Primitive, RovingFocusItem } from 'reka-ui'
import type { TabItem } from '../types'
import SIcon from './SIcon.vue'
import SMenu from './SMenu.vue'
import SMenuRadioGroup from './SMenuRadioGroup.vue'
import SMenuRadioItem from './SMenuRadioItem.vue'
import SMenuSection from './SMenuSection.vue'
import SMotionText from './SMotionText.vue'
import { tabListContextKey } from '../internal/tab-list-context'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ label: string; options: readonly TabItem[]; inTabList?: boolean; direction?: 'ltr' | 'rtl' }>()
const model = defineModel<string>()
const tabList = inject(tabListContextKey, undefined)
const inTabStrip = computed(() => Boolean(props.inTabList || tabList))
const value = computed({
  get: () => tabList?.value.value ?? model.value,
  set(next) {
    if (tabList && next !== undefined) tabList.select(next)
    model.value = next
  },
})
const open = defineModel<boolean>('open')
const attrs = useAttrs()
const active = computed(() => props.options.find(option => option.value === value.value && !option.disabled))
const disabled = computed(() => !props.options.some(option => !option.disabled))

function triggerAttrs() {
  const own = new Set(['role', 'tabindex', 'tabIndex', 'type', 'aria-haspopup', 'aria-expanded', 'aria-controls'])
  return Object.fromEntries(Object.entries(attrs).filter(([name]) => !own.has(name)))
}
</script>

<template>
  <SMenu v-model:open="open" :menu-label="label" :direction="direction" :disabled="disabled">
    <template #trigger>
      <component :is="inTabStrip ? RovingFocusItem : Primitive" as-child
        :active="inTabStrip ? Boolean(active) : undefined" :focusable="inTabStrip ? !disabled : undefined">
        <button v-bind="triggerAttrs()" type="button" class="sy-tabs__trigger sy-tab-menu" :disabled="disabled"
          :data-tab-selected="Boolean(active) || undefined" :data-disabled="disabled ? '' : undefined">
          <SIcon v-if="active?.selectedIcon ?? active?.icon" :name="active?.selectedIcon ?? active?.icon" size="sm" />
          <SMotionText :value="active?.label ?? label" /><SIcon name="chevron" class="sy-top-nav-menu__chevron" />
        </button>
      </component>
    </template>
    <SMenuSection :label="label">
      <SMenuRadioGroup v-model="value">
        <SMenuRadioItem v-for="option in options" :key="option.value" :value="option.value" :label="option.label"
          :disabled="option.disabled" close-on-select />
      </SMenuRadioGroup>
    </SMenuSection>
  </SMenu>
</template>
