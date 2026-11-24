<script setup lang="ts">
import { computed, inject } from 'vue'
import { Primitive, RovingFocusItem } from 'reka-ui'
import { tabListContextKey } from '../internal/tab-list-context'
import SIcon from './SIcon.vue'

const props = defineProps<{
  value: string
  label: string
  href?: string
  hideLabel?: boolean
  panelId?: string
  icon?: string
  selectedIcon?: string
  disabled?: boolean
}>()
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const list = inject(tabListContextKey, undefined)
const active = computed(() => props.value === list?.value.value)
const tabPattern = computed(() => Boolean(list?.isTabList.value))
const href = computed(() => tabPattern.value || props.disabled ? undefined : props.href)
const shownIcon = computed(() => active.value ? props.selectedIcon ?? props.icon : props.icon)

function select(event: MouseEvent) {
  if (props.disabled) {
    event.preventDefault()
    return
  }
  emit('click', event)
  if (!event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey) {
    list?.select(props.value)
  }
}
</script>

<template>
  <component :is="list ? RovingFocusItem : Primitive" as-child :active="list ? active : undefined" :focusable="list ? !disabled : undefined">
    <component :is="href ? 'a' : 'button'" class="sy-tab" data-sy-tab
      :href="href" :type="href ? undefined : 'button'" :data-state="active ? 'active' : 'inactive'"
      :role="tabPattern ? 'tab' : undefined" :aria-controls="tabPattern ? panelId : undefined"
      :aria-selected="tabPattern ? active : undefined" :aria-current="active && !tabPattern ? 'page' : undefined"
      :aria-disabled="disabled || undefined" :aria-label="hideLabel ? label : undefined" @click="select">
      <slot :name="active && $slots['selected-icon'] ? 'selected-icon' : 'icon'">
        <SIcon v-if="shownIcon" :name="shownIcon" class="sy-tab__icon" size="sm" />
      </slot>
      <span v-if="!hideLabel">{{ label }}</span>
      <slot name="end" />
    </component>
  </component>
</template>
