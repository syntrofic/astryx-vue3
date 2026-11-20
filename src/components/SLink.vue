<script setup lang="ts">
import { computed, useAttrs } from 'vue'
defineOptions({ inheritAttrs: false })
const props = defineProps<{
  href?: string
  disabled?: boolean
  target?: string
  rel?: string
}>()
const attrs = useAttrs()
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
  ><slot /></a>
</template>
