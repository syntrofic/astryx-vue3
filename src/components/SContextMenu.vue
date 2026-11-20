<script setup lang="ts">
import { computed, inject, onMounted, ref, useId, useTemplateRef, watch } from 'vue'
import { ContextMenuContent, ContextMenuPortal, ContextMenuRoot, ContextMenuTrigger } from 'reka-ui'
import { dialogContainer } from '../internal/dialog-container'
import SMenuItems from '../internal/SMenuItems.vue'
import type { MenuEntry } from '../types'

const props = withDefaults(defineProps<{
  label: string
  triggerLabel?: string
  items?: readonly MenuEntry[]
  defaultOpen?: boolean
  disabled?: boolean
  focusable?: boolean
  asChild?: boolean
  modal?: boolean
  direction?: 'ltr' | 'rtl'
  pressOpenDelay?: number
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
  offset?: number
}>(), {
  items: () => [], focusable: true, modal: true, pressOpenDelay: 500, side: 'bottom', align: 'start', offset: 4,
})
const emit = defineEmits<{ action: [id: string] }>()
defineSlots<{
  trigger(props: { open: boolean }): unknown
  default(props: { close: () => void }): unknown
}>()
const model = defineModel<boolean>('open')
const selected = defineModel<readonly string[]>('selected', { default: () => [] })
const open = computed(() => Boolean((model.value ?? props.defaultOpen) && !props.disabled))
const region = useTemplateRef<HTMLDivElement>('region')
const container = inject(dialogContainer, null)
const target = computed(() => container?.value ?? 'body')
const theme = ref<string>()
const menuId = `sy-context-${useId()}`
let origin: HTMLElement | undefined
let restore = true

function getTrigger() {
  return region.value?.querySelector<HTMLElement>('[data-sy-context-trigger]')
}
function refreshTheme(node = getTrigger()) {
  theme.value = node?.closest('[data-sy-theme]')?.getAttribute('data-sy-theme') ?? undefined
}
function remember(event: Event) {
  if (props.disabled) return
  const root = event.currentTarget as HTMLElement
  const focusable = (event.target as Element | null)?.closest<HTMLElement>('button:not(:disabled), input:not(:disabled), [href], [tabindex]')
  origin = focusable && root.contains(focusable) ? focusable : root
  restore = true
  refreshTheme(root)
}
function keys(event: KeyboardEvent) {
  if (props.disabled || event.defaultPrevented || event.target !== event.currentTarget) return
  if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10') && !(event.ctrlKey && event.key === 'Enter')) return
  event.preventDefault()
  remember(event)
  model.value = true
}
function outside(event: CustomEvent<{ originalEvent: PointerEvent | FocusEvent }>) {
  if (event.defaultPrevented) return
  const pointer = event.detail.originalEvent
  if ('button' in pointer && pointer.button === 2 && pointer.target instanceof Node && getTrigger()?.contains(pointer.target)) {
    event.preventDefault()
  } else if (!props.modal) {
    restore = false
  }
}
function closeFocus(event: Event) {
  if (event.defaultPrevented || !restore) return
  const anchor = origin?.isConnected ? origin : getTrigger()
  if (!anchor?.isConnected || anchor.matches(':disabled')) return
  event.preventDefault()
  anchor.focus({ preventScroll: true })
}
onMounted(() => refreshTheme())
watch(open, showing => {
  if (showing) {
    restore = true
    refreshTheme()
  }
})
watch(() => props.disabled, disabled => { if (disabled && (model.value ?? props.defaultOpen)) model.value = false })
</script>

<template>
  <div ref="region" class="sy-context-menu">
    <ContextMenuRoot :open="open" :modal="modal" :dir="direction" :press-open-delay="pressOpenDelay" @update:open="model = $event">
      <ContextMenuTrigger :as-child="asChild" as="div" class="sy-context-menu__trigger" data-sy-context-trigger
        :disabled="disabled" :role="asChild ? undefined : 'group'" :tabindex="focusable && !disabled ? 0 : undefined" :aria-label="triggerLabel"
        :aria-haspopup="!disabled ? 'menu' : undefined" :aria-expanded="!disabled ? open : undefined"
        :aria-controls="open ? menuId : undefined"
        @contextmenu="remember" @pointerdown="remember" @keydown="keys" @focusin="refreshTheme()">
        <slot name="trigger" :open="open">{{ triggerLabel ?? label }}</slot>
      </ContextMenuTrigger>
      <ContextMenuPortal :to="target">
        <ContextMenuContent :id="menuId" class="sy-floating-panel sy-menu sy-context-menu__panel" :data-sy-theme="theme"
          :aria-label="label" :side="side" :side-offset="offset" :align="align" :collision-padding="12" loop
          @interact-outside="outside" @close-auto-focus="closeFocus">
          <slot :close="() => { model = false }">
            <SMenuItems :items="items" :selected="selected" context :target="target" :theme="theme"
              @action="emit('action', $event)" @change="selected = $event" />
          </slot>
        </ContextMenuContent>
      </ContextMenuPortal>
    </ContextMenuRoot>
  </div>
</template>
