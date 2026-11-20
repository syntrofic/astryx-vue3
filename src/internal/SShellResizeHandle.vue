<script setup lang="ts">
import { computed, ref } from 'vue'

const props = withDefaults(defineProps<{
  controls: string
  label: string
  value: number
  min: number
  max: number
  edge: 'start' | 'end'
  axis?: 'horizontal' | 'vertical'
  step?: number
  disabled?: boolean
  canToggle?: boolean
  valueText?: string
}>(), { axis: 'horizontal', step: 8 })
const emit = defineEmits<{ resize: [size: number, rawSize?: number]; dragging: [value: boolean]; toggle: [] }>()
const handle = ref<HTMLElement | null>(null)
let drag: { id: number; coordinate: number; width: number; direction: number } | undefined
const value = computed(() => Math.min(Math.max(props.value, props.min), props.max))
function direction() {
  const node = handle.value
  const rtl = props.axis === 'horizontal' && node && node.ownerDocument.defaultView?.getComputedStyle(node).direction === 'rtl'
  return (props.edge === 'start' ? 1 : -1) * (rtl ? -1 : 1)
}
function coordinate(event: PointerEvent) {
  return props.axis === 'horizontal' ? event.clientX : event.clientY
}
function resize(next: number, byPointer = false) {
  if (props.disabled) return
  emit('resize', Math.round(Math.min(Math.max(next, props.min), props.max)), byPointer ? next : undefined)
}
function pointerDown(event: PointerEvent) {
  if (props.disabled || event.button !== 0 || drag) return
  const node = handle.value
  if (!node) return
  drag = { id: event.pointerId, coordinate: coordinate(event), width: value.value, direction: direction() }
  node.setPointerCapture(event.pointerId)
  emit('dragging', true)
}
function pointerMove(event: PointerEvent) {
  if (drag?.id !== event.pointerId) return
  resize(drag.width + (coordinate(event) - drag.coordinate) * drag.direction, true)
}
function stop(event: PointerEvent) {
  if (drag?.id !== event.pointerId) return
  drag = undefined
  emit('dragging', false)
}
function keyboard(event: KeyboardEvent) {
  if (props.disabled) return
  const step = props.step * (event.shiftKey ? 3 : 1)
  const previous = props.axis === 'horizontal' ? 'ArrowLeft' : 'ArrowUp'
  const next = props.axis === 'horizontal' ? 'ArrowRight' : 'ArrowDown'
  switch (event.key) {
    case previous: resize(value.value - step * direction()); break
    case next: resize(value.value + step * direction()); break
    case 'Home': resize(props.min); break
    case 'End': resize(props.max); break
    case 'Enter':
      if (!props.canToggle) return
      emit('toggle')
      break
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
    :tabindex="disabled ? -1 : 0"
    :aria-disabled="disabled || undefined"
    :aria-orientation="axis === 'horizontal' ? 'vertical' : 'horizontal'"
    :aria-label="label"
    :aria-controls="controls"
    :aria-valuemin="min"
    :aria-valuemax="max"
    :aria-valuenow="value"
    :aria-valuetext="valueText"
    @dblclick="!disabled && canToggle && emit('toggle')"
    @pointerdown="pointerDown"
    @pointermove="pointerMove"
    @pointerup="stop"
    @pointercancel="stop"
    @lostpointercapture="stop"
    @keydown="keyboard"
  ><slot /></div>
</template>
