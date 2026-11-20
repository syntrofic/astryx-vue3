<script setup lang="ts">
import { computed } from 'vue'
import { ToastViewport, useToastManager } from 'reka-ui'
import SToast from '../components/SToast.vue'

const props = defineProps<{
  placement: 'top-start' | 'top' | 'top-end' | 'bottom-start' | 'bottom' | 'bottom-end'
  maxVisible: number
  viewportLabel: string
  dismissLabel?: string
  hotkey?: string[]
  expanded?: boolean
}>()

const { toasts } = useToastManager()
const entries = computed(() => {
  let visible = 0
  return toasts.value.map(toast => {
    if (!toast.open || visible++ < props.maxVisible) return toast
    return { ...toast, duration: Number.POSITIVE_INFINITY }
  })
})
</script>

<template>
  <ToastViewport
    :label="viewportLabel"
    :hotkey="hotkey"
    class="sy-toast-viewport"
    :data-placement="placement"
    :data-force-expanded="expanded || undefined"
  />
  <SToast v-for="toast in entries" :key="toast.id" :toast="toast" :dismiss-label="dismissLabel" />
</template>
