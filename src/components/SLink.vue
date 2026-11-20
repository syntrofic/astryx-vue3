<script setup lang="ts">
import { computed, inject, useAttrs } from 'vue'
import { navigateLink, routerContext } from '../internal/router'
defineOptions({ inheritAttrs: false })
const props = defineProps<{
  href?: string
  disabled?: boolean
  target?: string
  rel?: string
}>()
const attrs = useAttrs()
const router = inject(routerContext, null)
const href = computed(() => props.href === undefined ? undefined : router?.useHref?.(props.href) ?? props.href)
const relationship = computed(() => {
  const tokens = props.rel?.split(/\s+/).filter(Boolean) ?? []
  if (props.target === '_blank' && !tokens.includes('noopener') && !tokens.includes('noreferrer')) tokens.push('noopener')
  return tokens.join(' ') || undefined
})

function click(event: MouseEvent) {
  if (!props.disabled) return
  event.preventDefault()
  event.stopImmediatePropagation()
}
</script>

<template>
  <a
    v-bind="attrs"
    class="sy-link"
    :href="disabled ? undefined : href"
    :target="target"
    :rel="relationship"
    :role="disabled ? 'link' : undefined"
    :aria-disabled="disabled || undefined"
    :tabindex="disabled ? -1 : undefined"
    @click.capture="click"
    @click="navigateLink(router, $props.href, $event)"
  ><slot /></a>
</template>
