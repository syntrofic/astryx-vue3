<script setup lang="ts">
import { inject, nextTick, ref, useTemplateRef, watch } from 'vue'
import { buttonGroup } from '../internal/button-group'
import type { ButtonSize, ButtonVariant } from '../types'

const props = withDefaults(defineProps<{
  variant?: ButtonVariant
  size?: ButtonSize
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  loading?: boolean
}>(), {
  type: 'button',
})

const group = inject(buttonGroup, null)
const spinnerSlot = useTemplateRef<HTMLSpanElement>('spinnerSlot')
const spinning = ref(props.loading)

watch(() => props.loading, async (loading, _, onCleanup) => {
  if (loading) {
    spinning.value = true
    return
  }
  let current = true
  onCleanup(() => { current = false })
  await nextTick()
  const transitions = spinnerSlot.value?.getAnimations() ?? []
  await Promise.allSettled(transitions.map(animation => animation.finished))
  if (current) spinning.value = false
})

function guardActivation(event: MouseEvent) {
  if (props.loading) {
    event.preventDefault()
    event.stopImmediatePropagation()
    return
  }

  const button = event.currentTarget as HTMLButtonElement
  if (event.detail > 0 && button.ownerDocument.activeElement !== button) {
    button.focus({ preventScroll: true })
  }
}
</script>

<template>
  <button
    class="sy-button"
    :data-variant="variant ?? group?.variant ?? 'primary'"
    :data-size="size ?? group?.size ?? 'md'"
    :type="type"
    :disabled="disabled || group?.disabled"
    :aria-disabled="loading || undefined"
    :aria-busy="loading || undefined"
    :data-loading="loading || undefined"
    @click.capture="guardActivation"
  >
    <span class="sy-button__inner">
      <span v-if="$slots.start" class="sy-button__start"><slot name="start" /></span>
      <span ref="spinnerSlot" class="sy-button__spinner-slot" aria-hidden="true">
        <span class="sy-button__spinner" :data-spinning="spinning || undefined" />
      </span>
      <span class="sy-button__label"><slot /></span>
      <span v-if="$slots.end" class="sy-button__end"><slot name="end" /></span>
    </span>
  </button>
</template>
