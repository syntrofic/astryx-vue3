<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'

export type ScrollEdge = 'top' | 'bottom' | 'start' | 'end'

const props = withDefaults(defineProps<{
  label?: string
  orientation?: 'vertical' | 'horizontal' | 'both'
  size?: number
  offset?: number
  hideScrollBar?: boolean
  edges?: readonly ScrollEdge[]
}>(), { orientation: 'vertical', size: 22, offset: 1 })
const emit = defineEmits<{ 'visibility-change': [edges: ScrollEdge[]]; scroll: [event: Event] }>()
const viewport = useTemplateRef<HTMLDivElement>('viewport')
const content = useTemplateRef<HTMLDivElement>('content')
const visible = shallowRef<ScrollEdge[]>([])
const scrollable = shallowRef(false)
const vertical = computed(() => props.orientation !== 'horizontal')
const horizontal = computed(() => props.orientation !== 'vertical')
let frame = 0
let cleanup: (() => void) | undefined

function update() {
  const node = viewport.value
  if (!node) return
  const threshold = Number.isFinite(props.offset) ? Math.max(1, props.offset) : 1
  const top = Math.max(0, node.scrollTop)
  const start = Math.max(0, (node.matches(':dir(rtl)') ? -1 : 1) * node.scrollLeft)
  const height = Math.max(0, node.scrollHeight - node.clientHeight)
  const width = Math.max(0, node.scrollWidth - node.clientWidth)
  const next: ScrollEdge[] = []
  if (vertical.value && top > threshold) next.push('top')
  if (vertical.value && height - top > threshold) next.push('bottom')
  if (horizontal.value && start > threshold) next.push('start')
  if (horizontal.value && width - start > threshold) next.push('end')
  const allowed = props.edges ? next.filter(edge => props.edges!.includes(edge)) : next
  scrollable.value = (vertical.value && height > 1) || (horizontal.value && width > 1)
  if (visible.value.join(' ') !== allowed.join(' ')) {
    visible.value = allowed
    emit('visibility-change', allowed)
  }
}

function schedule() {
  const win = viewport.value?.ownerDocument.defaultView
  if (!win || frame) return
  frame = win.requestAnimationFrame(() => { frame = 0; update() })
}

function scroll(event: Event) {
  emit('scroll', event)
  schedule()
}

onMounted(() => {
  const node = viewport.value
  const body = content.value
  const win = node?.ownerDocument.defaultView
  if (!node || !body || !win) return
  const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : undefined
  resize?.observe(node)
  resize?.observe(body)
  const mutations = new MutationObserver(schedule)
  mutations.observe(body, { childList: true, subtree: true, characterData: true })
  win.addEventListener('resize', schedule)
  body.addEventListener('load', schedule, true)
  cleanup = () => {
    resize?.disconnect()
    mutations.disconnect()
    win.removeEventListener('resize', schedule)
    body.removeEventListener('load', schedule, true)
    if (frame) win.cancelAnimationFrame(frame)
  }
  update()
})
watch(() => [props.orientation, props.offset, props.edges], schedule, { deep: true })
onBeforeUnmount(() => cleanup?.())
</script>

<template>
  <div
    class="sy-scroll-shadow"
    :data-orientation="orientation"
    :data-hide-scrollbar="hideScrollBar || undefined"
    :style="{ '--sy-scroll-edge-size': `${Number.isFinite(size) ? Math.max(0, size) : 22}px` }"
  >
    <div
      ref="viewport"
      class="sy-scroll-shadow__viewport"
      :role="label ? 'region' : undefined"
      :aria-label="label"
      :tabindex="scrollable ? 0 : undefined"
      @scroll.passive="scroll"
    >
      <div ref="content" class="sy-scroll-shadow__content"><slot /></div>
    </div>
    <span
      v-for="edge in (['top', 'bottom', 'start', 'end'] as const)"
      :key="edge"
      class="sy-scroll-shadow__edge"
      :data-edge="edge"
      :data-visible="visible.includes(edge) || undefined"
      aria-hidden="true"
    />
  </div>
</template>
