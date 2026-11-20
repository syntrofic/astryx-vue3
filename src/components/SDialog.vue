<script setup lang="ts">
import { onBeforeUnmount, provide, useId, useTemplateRef, watchPostEffect } from 'vue'
import SButton from './SButton.vue'
import { dialogContainer } from '../internal/dialog-container'
import { lockDocumentScroll } from '../internal/document-scroll'

const props = withDefaults(defineProps<{
  title: string
  description?: string
  dismissLabel?: string
  size?: 'sm' | 'md' | 'lg'
  closeOnBackdrop?: boolean
  closeOnEscape?: boolean
  showCloseButton?: boolean
}>(), {
  dismissLabel: 'Close',
  size: 'sm',
  closeOnBackdrop: true,
  closeOnEscape: true,
})

const open = defineModel<boolean>('open')
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
provide(dialogContainer, dialog)
const panel = useTemplateRef<HTMLDivElement>('panel')
const id = `sy-dialog-${useId()}`
let operation = 0
let releaseScroll: (() => void) | undefined
let pressedOutside = false

function close() {
  open.value = false
}

function finish() {
  if (dialog.value?.open) return
  releaseScroll?.()
  releaseScroll = undefined
  close()
}

watchPostEffect(() => {
  const element = dialog.value
  const content = panel.value
  const visible = open.value
  if (!element || !content) return
  const current = ++operation

  if (visible) {
    if (!element.open) {
      element.showModal()
      releaseScroll ??= lockDocumentScroll(element.ownerDocument)
      content.getBoundingClientRect()
    }
    element.dataset.visible = ''
    const entry = [...element.getAnimations(), ...content.getAnimations()]
    void Promise.allSettled(entry.map(animation => animation.finished)).then(() => {
      if (operation === current && open.value && element.open) element.dataset.settled = ''
    })
    return
  }

  if (!element.open) return
  if (element.hasAttribute('data-settled')) {
    delete element.dataset.settled
    content.getBoundingClientRect()
  }
  delete element.dataset.visible
  const animations = [...element.getAnimations(), ...content.getAnimations()]
  void Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
    if (operation === current && element.open) {
      element.close()
      releaseScroll?.()
      releaseScroll = undefined
    }
  })
})

onBeforeUnmount(() => {
  operation++
  dialog.value?.close()
  releaseScroll?.()
  releaseScroll = undefined
})

function cancel() {
  if (props.closeOnEscape) close()
}

function outside(event: MouseEvent) {
  const target = event.currentTarget as HTMLDialogElement
  if (target !== event.target) return false
  const { left, right, top, bottom } = target.getBoundingClientRect()
  return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom
}

function pointerDown(event: PointerEvent) {
  pressedOutside = outside(event)
}

function backdropClick(event: MouseEvent) {
  if (props.closeOnBackdrop && pressedOutside && outside(event)) close()
  pressedOutside = false
}

function keepTabInside(event: KeyboardEvent) {
  if (event.key !== 'Tab' || !dialog.value) return
  const element = dialog.value
  const controls = [...element.querySelectorAll<HTMLElement>(
    'a[href], button, input, select, textarea, [tabindex], [contenteditable="true"]',
  )].filter(control => control.tabIndex >= 0 && !control.matches(':disabled') &&
    !control.closest('[inert], [hidden]') && control.getClientRects().length > 0)
  if (!controls.length) {
    event.preventDefault()
    return
  }

  const first = controls[0]
  const last = controls.at(-1)
  const active = element.ownerDocument.activeElement
  if (event.shiftKey ? active === first : active === last) {
    event.preventDefault()
    const destination = event.shiftKey ? last : first
    destination?.focus()
  }
}
</script>

<template>
  <dialog
    ref="dialog"
    class="sy-dialog"
    :data-size="size"
    :aria-labelledby="`${id}-title`"
    :aria-describedby="description ? `${id}-description` : undefined"
    @cancel.prevent="cancel"
    @close="finish"
    @pointerdown="pointerDown"
    @click="backdropClick"
    @keydown="keepTabInside"
  >
    <div ref="panel" class="sy-dialog__panel">
      <header class="sy-dialog__header">
        <h2 :id="`${id}-title`" class="sy-dialog__title">{{ title }}</h2>
        <SButton v-if="showCloseButton" size="sm" variant="ghost" @click="close">{{ dismissLabel }}</SButton>
        <p v-if="description" :id="`${id}-description`" class="sy-dialog__description">{{ description }}</p>
      </header>
      <div v-if="$slots.default" class="sy-dialog__body"><slot /></div>
      <footer v-if="$slots.footer || !showCloseButton" class="sy-dialog__footer">
        <slot name="footer" :close="close">
          <SButton size="sm" variant="secondary" autofocus @click="close">{{ dismissLabel }}</SButton>
        </slot>
      </footer>
    </div>
  </dialog>
</template>
