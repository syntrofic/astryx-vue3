<script setup lang="ts">
import { computed, inject, onScopeDispose, watchPostEffect } from 'vue'
import { avatarSizeContext, avatarStatusContext } from '../internal/avatar-context'

const props = withDefaults(defineProps<{ variant?: 'success' | 'neutral' | 'error'; label?: string }>(), { variant: 'success' })
const report = inject(avatarStatusContext, null)
const avatarSize = inject(avatarSizeContext, () => 36)
const geometry = computed(() => {
  const size = avatarSize()
  if (size <= 36) return { dot: 10, border: 1, icon: 0, stroke: 1 }
  if (size <= 72) return { dot: 20, border: 2, icon: 12, stroke: 1.5 }
  return { dot: 32, border: 4, icon: 18, stroke: 2 }
})
const field = computed(() => geometry.value.dot - geometry.value.border * 2)
const style = computed(() => ({
  '--sy-avatar-status-size': geometry.value.dot + 'px',
  '--sy-avatar-status-border': geometry.value.border + 'px',
  '--sy-avatar-status-icon': geometry.value.icon + 'px',
}))
if (report) {
  const key = Symbol()
  watchPostEffect(() => report(key, props.label))
  onScopeDispose(() => report(key))
}
</script>

<template>
  <span class="sy-avatar-status" :data-variant="variant" :style="style"
    :role="!report && label ? 'img' : undefined" :aria-label="!report ? label : undefined" :aria-hidden="report || !label ? true : undefined">
    <span v-if="$slots.default && geometry.icon" class="sy-avatar-status__icon"><slot /></span>
    <svg v-else-if="variant !== 'success'" :viewBox="'0 0 ' + field + ' ' + field" :width="field" :height="field"
      fill="none" stroke="currentColor" :stroke-width="geometry.stroke" aria-hidden="true">
      <circle v-if="variant === 'neutral'" :cx="field / 2" :cy="field / 2" :r="(field - geometry.stroke) / 2" />
      <path v-else :d="'M ' + (field * .125 + geometry.stroke / 2) + ' ' + field / 2 + ' H ' + (field * .875 - geometry.stroke / 2)"
        stroke-linecap="round" />
    </svg>
  </span>
</template>
