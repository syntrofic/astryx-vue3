<script setup lang="ts">
import { computed, ref } from 'vue'

const props = defineProps<{
  controls: string
  label: string
  value: number
  min: number
  max: number
  edge: 'start' | 'end'
}>()
const emit = defineEmits<{ resize: [size: number]; dragging: [value: boolean] }>()
const handle = ref<HTMLElement | null>(null)
let drag: { id: number; x: number; width: number; direction: number } | undefined
const value = computed(() => Math.min(Math.max(props.value, props.min), props.max))
function direction() {
  const node = handle.value
  const rtl = node && node.ownerDocument.defaultView?.getComputedStyle(node).direction === 'rtl'
  return (props.edge === 'start' ? 1 : -1) * (rtl ? -1 : 1)
}
function resize(next: number) {
  emit('resize', Math.round(Math.min(Math.max(next, props.min), props.max)))
}
function pointerDown(event: PointerEvent) {
  if (event.button !== 0 || drag) return
  const node = handle.value
  if (!node) return
  drag = { id: event.pointerId, x: event.clientX, width: value.value, direction: direction() }
  node.setPointerCapture(event.pointerId)
  emit('dragging', true)
}
function pointerMove(event: PointerEvent) {
  if (drag?.id !== event.pointerId) return
  resize(drag.width + (event.clientX - drag.x) * drag.direction)
}
function stop(event: PointerEvent) {
  if (drag?.id !== event.pointerId) return
  drag = undefined
  emit('dragging', false)
}
function keyboard(event: KeyboardEvent) {
  const step = event.shiftKey ? 24 : 8
  switch (event.key) {
    case 'ArrowLeft': resize(value.value - step * direction()); break
    case 'ArrowRight': resize(value.value + step * direction()); break
    case 'Home': resize(props.min); break
    case 'End': resize(props.max); break
    default: return
  }
  event.preventDefault()
}
</script>

<template>
  <div
    ref="handle"
    class="sy-shell-resize"
    role="separator"
    tabindex="0"
    aria-orientation="vertical"
    :aria-label="label"
    :aria-controls="controls"
    :aria-valuemin="min"
    :aria-valuemax="max"
    :aria-valuenow="value"
    @pointerdown="pointerDown"
    @pointermove="pointerMove"
    @pointerup="stop"
    @pointercancel="stop"
    @lostpointercapture="stop"
    @keydown="keyboard"
  />
</template>
