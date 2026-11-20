<script setup lang="ts">
import { computed } from 'vue'
import { ToastProvider, type GlobalToastManager } from 'reka-ui'
import SToastViewport from '../internal/SToastViewport.vue'

const props = withDefaults(defineProps<{
  queue?: GlobalToastManager
  label?: string
  viewportLabel?: string
  dismissLabel?: string
  duration?: number
  maxVisible?: number
  placement?: 'top-start' | 'top' | 'top-end' | 'bottom-start' | 'bottom' | 'bottom-end'
  hotkey?: string[]
  expanded?: boolean
  disableSwipe?: boolean
}>(), {
  label: 'Notification',
  viewportLabel: 'Notifications ({hotkey})',
  maxVisible: 3,
  placement: 'bottom',
})
const limit = computed(() => Number.isFinite(props.maxVisible) ? Math.max(1, Math.floor(props.maxVisible)) : 3)
const swipeDirection = computed(() => props.placement.endsWith('-start') ? 'left' : props.placement.endsWith('-end') ? 'right'
  : props.placement === 'top' ? 'up' : 'down')
</script>

<template>
  <ToastProvider
    :toast-manager="queue"
    :label="label"
    :duration="duration"
    :limit="limit"
    :swipe-direction="swipeDirection"
    :disable-swipe="disableSwipe"
  >
    <slot />
    <SToastViewport
      :placement="placement"
      :viewport-label="viewportLabel"
      :dismiss-label="dismissLabel"
      :max-visible="limit"
      :hotkey="hotkey"
      :expanded="expanded"
    />
  </ToastProvider>
</template>
