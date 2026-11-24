<script setup lang="ts">
import { provide } from 'vue'
import { buttonGroup } from '../internal/button-group'
import { useListFocus } from '../internal/list-focus'
import type { ButtonElevation, ButtonSize, ButtonVariant } from '../types'

const props = withDefaults(defineProps<{
  label?: string
  size?: ButtonSize
  elevation?: ButtonElevation
  joined?: boolean
  variant?: ButtonVariant
  disabled?: boolean
  orientation?: 'horizontal' | 'vertical'
}>(), { joined: true, orientation: 'horizontal' })
provide(buttonGroup, props)

const memberSelector = 'button, a[href], [tabindex]'
const { listRef, handleFocus, handleKeyDown } = useListFocus(() => ({
  itemSelector: memberSelector,
  boundarySelector: '[role="group"], [popover], [role="menu"], [role="dialog"]',
  orientation: props.orientation,
  hasRovingTabIndex: props.joined,
}))

function onKeydown(event: KeyboardEvent) {
  if (props.joined && !props.disabled && event.target instanceof Element && event.target.matches(memberSelector)) handleKeyDown(event)
}
</script>

<template>
  <div ref="listRef" class="sy-button-group" role="group" :aria-label="label" :data-orientation="orientation"
    :aria-disabled="disabled || undefined" @focusin="handleFocus" @keydown="onKeydown"
    :data-elevation="elevation ?? 'none'" :data-joined="joined || undefined">
    <slot />
  </div>
</template>
