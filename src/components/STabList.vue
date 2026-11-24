<script setup lang="ts">
import { computed, nextTick, onMounted, onScopeDispose, onUpdated, provide, ref, useTemplateRef, watch } from 'vue'
import { RovingFocusGroup } from 'reka-ui'
import type { ButtonSize } from '../types'
import SButton from './SButton.vue'
import { observeResize } from '../internal/resize-observer'
import { prefersReducedMotion } from '../internal/motion'
import { tabListContextKey } from '../internal/tab-list-context'

const props = withDefaults(defineProps<{
  size?: ButtonSize
  layout?: 'hug' | 'fill'
  divider?: boolean
  fullBleed?: boolean
  role?: string
  label?: string
  overflow?: 'auto' | 'scroll' | 'visible'
}>(), { size: 'md', layout: 'hug', overflow: 'auto' })

const value = defineModel<string>()
const isTabList = computed(() => props.role === 'tablist')
provide(tabListContextKey, { value, isTabList, select: next => { value.value = next } })

const strip = useTemplateRef<HTMLDivElement>('strip')
const canScrollStart = ref(false)
const canScrollEnd = ref(false)
let stopObserving: (() => void) | undefined
function updateScrollEdges() {
  const element = strip.value
  if (!element) return
  const start = Math.abs(element.scrollLeft)
  canScrollStart.value = start > 1
  canScrollEnd.value = element.scrollWidth - element.clientWidth - start > 1
}
function scroll(direction: -1 | 1) {
  const element = strip.value
  if (!element) return
  const multiplier = element.matches(':dir(rtl)') ? -1 : 1
  element.scrollBy({ left: direction * multiplier * element.clientWidth * .75, behavior: prefersReducedMotion(element) ? 'auto' : 'smooth' })
}
function revealSelected() {
  const element = strip.value
  const selected = element?.querySelector<HTMLElement>('[data-sy-tab][data-state="active"]')
  if (!element || !selected || props.overflow === 'visible') return
  const bounds = element.getBoundingClientRect()
  const item = selected.getBoundingClientRect()
  const offset = item.left < bounds.left ? item.left - bounds.left : item.right > bounds.right ? item.right - bounds.right : 0
  if (offset) element.scrollBy({ left: offset, behavior: prefersReducedMotion(element) ? 'auto' : 'smooth' })
}

onMounted(() => {
  if (!strip.value || !strip.value.ownerDocument.defaultView) return
  stopObserving = observeResize(strip.value, strip.value.ownerDocument.defaultView, updateScrollEdges)
  revealSelected()
  updateScrollEdges()
})
onScopeDispose(() => stopObserving?.())
onUpdated(updateScrollEdges)
watch(value, () => void nextTick(revealSelected))
watch(props, () => void nextTick(updateScrollEdges))
</script>

<template>
  <component :is="isTabList ? 'div' : 'nav'" class="sy-tab-list" :role="role" :aria-label="label ?? 'Tabs'"
    :data-size="size" :data-layout="layout" :data-overflow="overflow" :data-divider="divider || undefined" :data-full-bleed="fullBleed || undefined">
    <RovingFocusGroup as-child :orientation="isTabList ? 'horizontal' : undefined" loop>
      <div ref="strip" class="sy-tab-list__strip" @scroll.passive="updateScrollEdges">
        <slot />
      </div>
    </RovingFocusGroup>
    <SButton v-if="overflow !== 'visible' && canScrollStart" class="sy-tab-list__arrow sy-tab-list__arrow--start" variant="ghost"
      icon="chevron-left" icon-only label="Scroll tabs backward" @click="scroll(-1)" />
    <SButton v-if="overflow !== 'visible' && canScrollEnd" class="sy-tab-list__arrow sy-tab-list__arrow--end" variant="ghost"
      icon="chevron-right" icon-only label="Scroll tabs forward" @click="scroll(1)" />
  </component>
</template>
