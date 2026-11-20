<script setup lang="ts">
import { computed, inject } from 'vue'
import { navigateLink, routerContext } from './router'
import type { NavigationItem } from './shell-layout'

const props = defineProps<{ item: NavigationItem; current?: boolean; compact?: boolean }>()
const emit = defineEmits<{ activate: [item: NavigationItem, event: MouseEvent] }>()
const router = inject(routerContext, null)
const href = computed(() => props.item.disabled ? undefined :
  props.item.href && (router?.useHref?.(props.item.href) ?? props.item.href))

function activate(event: MouseEvent) {
  if (props.item.disabled || event.defaultPrevented || event.button !== 0 ||
    event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  if (href.value && props.item.target && props.item.target !== '_self') return
  emit('activate', props.item, event)
  navigateLink(router, props.item.href, event)
}
</script>

<template>
  <component
    :is="item.href && !item.disabled ? 'a' : 'button'"
    class="sy-navigation-link"
    :type="!item.href || item.disabled ? 'button' : undefined"
    :href="href"
    :target="href ? item.target : undefined"
    :disabled="item.disabled || undefined"
    :aria-current="current ? 'page' : undefined"
    :aria-label="compact ? item.label : undefined"
    :title="compact ? item.label : undefined"
    @click="activate"
  >
    <slot />
  </component>
</template>
