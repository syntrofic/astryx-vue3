<script setup lang="ts">
import { computed, inject, onMounted, provide, shallowRef, useId, useSlots, useTemplateRef, watch } from 'vue'
import { DialogClose, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogRoot, DialogTitle, DialogTrigger } from 'reka-ui'
import { dialogContainer } from './dialog-container'
import { panelDepth, type PanelSnapPoint, type SheetOptions } from './panel'
import { usePanelPosition } from './use-panel-position'
import SButton from '../components/SButton.vue'

const props = withDefaults(defineProps<SheetOptions>(), { dismissOnDrag: true })
const slots = useSlots()
const open = defineModel<boolean>('open', { default: false })
const snapPoint = defineModel<PanelSnapPoint | null>('snapPoint')
const anchor = useTemplateRef<HTMLElement>('anchor')
const dialog = inject(dialogContainer, null)
const depth = inject(panelDepth, 0)
provide(panelDepth, depth + 1)
const contentId = `sy-panel-${useId()}`
const defaultPortal = shallowRef<HTMLElement>()
const target = computed(() => props.portalTarget ?? dialog?.value ?? defaultPortal.value)
let restore: HTMLElement | null = null

function close() {
  open.value = false
}

onMounted(() => {
  const marker = anchor.value
  defaultPortal.value = marker?.closest<HTMLElement>('[data-sy-theme]') ?? marker?.ownerDocument.body
  if (open.value) restore = (marker?.ownerDocument.activeElement as HTMLElement | undefined) ?? null
})
watch(open, visible => {
  if (visible) restore = (anchor.value?.ownerDocument.activeElement as HTMLElement | undefined) ?? null
})

function restoreFocus(event: Event) {
  if (slots.trigger || !restore?.isConnected) return
  event.preventDefault()
  restore.focus({ preventScroll: true })
}

const { activeDrag, canResize, dragOffset, style, startDrag, moveDrag, endDrag, cancelDrag, activateHandle, moveHandle } =
  usePanelPosition(props, anchor, open, snapPoint, close)
const handles = computed(() => props.draggable && (canResize.value || props.dismissOnDrag !== false))
</script>

<template>
  <DialogRoot v-model:open="open" :modal="modal">
    <span ref="anchor" hidden />
    <DialogTrigger v-if="$slots.trigger" as-child :aria-controls="open ? contentId : undefined"><slot name="trigger" /></DialogTrigger>
    <DialogPortal :to="target">
      <div
        class="sy-panel-layer"
        :data-side="side"
        :data-detached="detached || undefined"
        :data-nested="depth > 0 || undefined"
        :style="{ '--sy-panel-depth': depth }"
      >
        <DialogOverlay v-if="modal" class="sy-panel-layer__backdrop" />
        <DialogContent
          class="sy-panel"
          :id="contentId"
          :aria-modal="modal || undefined"
          :data-size="size"
          :data-dragging="Boolean(activeDrag) || undefined"
          :data-drag-offset="Boolean(dragOffset) || undefined"
          :data-handled="handles || undefined"
          :style="style"
          v-bind="!description && !$slots.description ? { 'aria-describedby': undefined } : {}"
          @escape-key-down="!closeOnEscape && $event.preventDefault()"
          @pointer-down-outside="!closeOnBackdrop && $event.preventDefault()"
          @interact-outside="!closeOnBackdrop && $event.preventDefault()"
          @close-auto-focus="restoreFocus"
        >
          <component
            :is="canResize ? 'button' : 'div'"
            v-if="handles"
            :type="canResize ? 'button' : undefined"
            :aria-label="canResize ? resizeLabel : undefined"
            :aria-hidden="!canResize || undefined"
            class="sy-panel__handle"
            @pointerdown="startDrag"
            @pointermove="moveDrag"
            @pointerup="endDrag"
            @pointercancel="cancelDrag"
            @lostpointercapture="cancelDrag"
            @click="activateHandle"
            @keydown="moveHandle"
          />
          <header class="sy-panel__header">
            <DialogTitle class="sy-panel__title">{{ title }}</DialogTitle>
            <DialogClose v-if="!hideCloseButton" as-child>
              <SButton size="sm" variant="secondary">{{ dismissLabel }}</SButton>
            </DialogClose>
            <DialogDescription v-if="description || $slots.description" class="sy-panel__description">
              <slot name="description">{{ description }}</slot>
            </DialogDescription>
          </header>
          <div class="sy-panel__body"><slot :close="close" /></div>
          <footer v-if="$slots.footer" class="sy-panel__footer"><slot name="footer" :close="close" /></footer>
        </DialogContent>
      </div>
    </DialogPortal>
  </DialogRoot>
</template>
