import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch, type Ref } from 'vue'
import type { PanelSnapPoint, SheetOptions } from './panel'

interface Stop {
  point: PanelSnapPoint | null
  extent: number
}

interface Drag {
  id: number
  origin: number
  extent: number
  previousPosition: number
  previousTime: number
  velocity: number
}

const widths = { sm: 288, md: 392, lg: 540, full: Infinity }
const heights = { sm: 288, md: 424, lg: 640, full: Infinity }
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

function resolvePoint(point: PanelSnapPoint, available: number, rem: number) {
  if (typeof point === 'number') return point <= 1 ? point * available : point
  const scalar = Number.parseFloat(point)
  if (point.endsWith('%')) return scalar * available / 100
  if (point.endsWith('rem')) return scalar * rem
  return scalar
}

export function usePanelPosition(
  props: SheetOptions,
  anchor: Readonly<Ref<HTMLElement | null>>,
  open: Ref<boolean>,
  snapPoint: Ref<PanelSnapPoint | null | undefined>,
  close: () => void,
) {
  const viewport = shallowRef({ width: 0, height: 0, rem: 16 })
  const activeDrag = shallowRef<Drag>()
  const draggedExtent = ref<number>()
  const dragOffset = ref(0)
  const wasDragged = ref(false)

  const vertical = computed(() => props.side === 'top' || props.side === 'bottom')
  const sign = computed(() => props.side === 'left' || props.side === 'top' ? -1 : 1)
  const available = computed(() => Math.max(0, (
    vertical.value ? viewport.value.height : viewport.value.width
  ) - (props.detached ? 24 : 0)))
  const maximum = computed(() => Math.min(
    available.value, (vertical.value ? heights : widths)[props.size ?? 'md'],
  ))
  const minimum = computed(() => Math.min(120, maximum.value))
  const stops = computed<Stop[]>(() => {
    const mapped = (props.snapPoints ?? []).map(point => ({
      point,
      extent: clamp(resolvePoint(point, available.value, viewport.value.rem), minimum.value, maximum.value),
    })).filter(stop => Number.isFinite(stop.extent) && stop.extent < maximum.value)
    const byExtent = new Map(mapped.map(stop => [Math.round(stop.extent), stop]))
    const ordered: Stop[] = [...byExtent.values()].sort((a, b) => a.extent - b.extent)
    ordered.push({ point: null, extent: maximum.value })
    return ordered
  })
  const current = computed(() => {
    const point = snapPoint.value === undefined ? props.initialSnapPoint : snapPoint.value
    if (point === undefined) return stops.value[0]
    if (point === null) return stops.value[stops.value.length - 1]
    const target = clamp(resolvePoint(point, available.value, viewport.value.rem), minimum.value, maximum.value)
    return stops.value.reduce((nearest, stop) => Math.abs(stop.extent - target) < Math.abs(nearest.extent - target) ? stop : nearest)
  })
  const canResize = computed(() => stops.value.length > 1)
  const activeExtent = computed(() => draggedExtent.value ?? current.value.extent)

  function syncViewport() {
    const doc = anchor.value?.ownerDocument
    const win = doc?.defaultView
    if (!doc || !win) return
    viewport.value = {
      width: Math.min(doc.documentElement.clientWidth, win.visualViewport?.width ?? win.innerWidth),
      height: win.visualViewport?.height ?? win.innerHeight,
      rem: Number.parseFloat(win.getComputedStyle(doc.documentElement).fontSize) || 16,
    }
  }

  let cleanup: (() => void) | undefined
  onMounted(() => {
    syncViewport()
    const win = anchor.value?.ownerDocument.defaultView
    win?.addEventListener('resize', syncViewport)
    win?.visualViewport?.addEventListener('resize', syncViewport)
    cleanup = () => {
      win?.removeEventListener('resize', syncViewport)
      win?.visualViewport?.removeEventListener('resize', syncViewport)
    }
  })
  onBeforeUnmount(() => cleanup?.())

  function resetPosition() {
    activeDrag.value = undefined
    draggedExtent.value = undefined
    dragOffset.value = 0
  }
  watch(open, visible => {
    activeDrag.value = undefined
    if (visible) resetPosition()
  })

  function coordinate(event: PointerEvent) {
    return vertical.value ? event.clientY : event.clientX
  }

  function startDrag(event: PointerEvent) {
    if (!props.draggable || !open.value || !event.isPrimary || event.button !== 0 || activeDrag.value) return
    if (!canResize.value && props.dismissOnDrag === false) return
    const handle = event.currentTarget as HTMLElement
    const position = coordinate(event)
    wasDragged.value = false
    activeDrag.value = {
      id: event.pointerId, origin: position, extent: activeExtent.value,
      previousPosition: position, previousTime: event.timeStamp, velocity: 0,
    }
    handle.setPointerCapture(event.pointerId)
  }

  function moveDrag(event: PointerEvent) {
    const drag = activeDrag.value
    if (!drag || event.pointerId !== drag.id) return
    const position = coordinate(event)
    const delta = (position - drag.origin) * sign.value
    const elapsed = Math.max(1, event.timeStamp - drag.previousTime)
    drag.velocity = (position - drag.previousPosition) * sign.value / elapsed
    drag.previousTime = event.timeStamp
    drag.previousPosition = position
    if (Math.abs(delta) < 5 && !wasDragged.value) return
    wasDragged.value = true
    if (canResize.value) {
      draggedExtent.value = clamp(drag.extent - delta, Math.min(60, minimum.value), maximum.value)
    } else {
      dragOffset.value = Math.max(0, delta)
    }
  }

  function dismissFromDrag() {
    close()
    void nextTick(() => {
      if (open.value) resetPosition()
    })
  }

  function endDrag(event: PointerEvent) {
    const drag = activeDrag.value
    if (!drag || event.pointerId !== drag.id) return
    activeDrag.value = undefined
    if (!wasDragged.value) return

    const delta = (coordinate(event) - drag.origin) * sign.value
    const velocity = event.timeStamp - drag.previousTime < 90 ? drag.velocity : 0
    const mayDismiss = props.dismissOnDrag !== false
    if (!canResize.value) {
      const threshold = Math.min(112, drag.extent * .32)
      if (mayDismiss && (delta >= threshold || (delta > 35 && velocity > .6))) dismissFromDrag()
      else dragOffset.value = 0
      return
    }

    const extent = drag.extent - delta
    const lowest = stops.value[0].extent
    if (mayDismiss && extent < lowest * .56) {
      dismissFromDrag()
      return
    }

    const previous = stops.value.indexOf(current.value)
    const target = extent - clamp(velocity, -1.6, 1.6) * 100
    const nearest = stops.value.reduce((best, stop) => Math.abs(stop.extent - target) < Math.abs(best.extent - target) ? stop : best)
    const targetIndex = stops.value.indexOf(nearest)
    const index = props.sequential ? clamp(targetIndex, previous - 1, previous + 1) : targetIndex
    snapPoint.value = stops.value[index].point
    draggedExtent.value = undefined
  }

  function cancelDrag(event: PointerEvent) {
    if (activeDrag.value?.id === event.pointerId) resetPosition()
  }

  function activateHandle(event: MouseEvent) {
    if (event.detail > 0 && wasDragged.value) return
    if (!canResize.value) return
    const next = (stops.value.indexOf(current.value) + 1) % stops.value.length
    snapPoint.value = stops.value[next].point
  }

  function moveHandle(event: KeyboardEvent) {
    if (!canResize.value) return
    const keys = vertical.value ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight']
    const direction = event.key === keys[0] ? sign.value : event.key === keys[1] ? -sign.value : 0
    if (!direction && event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    const endpoint = event.key === 'Home' ? 0 : stops.value.length - 1
    const index = direction ? clamp(stops.value.indexOf(current.value) + direction, 0, stops.value.length - 1) : endpoint
    snapPoint.value = stops.value[index].point
  }

  const style = computed(() => ({
    '--sy-panel-extent': activeExtent.value ? `${activeExtent.value}px` : undefined,
    '--sy-panel-max-height': viewport.value.height ? `${viewport.value.height}px` : undefined,
    '--sy-panel-drag-x': !vertical.value && dragOffset.value ? `${dragOffset.value * sign.value}px` : undefined,
    '--sy-panel-drag-y': vertical.value && dragOffset.value ? `${dragOffset.value * sign.value}px` : undefined,
  }))

  return { activeDrag, canResize, dragOffset, style, startDrag, moveDrag, endDrag, cancelDrag, activateHandle, moveHandle }
}
