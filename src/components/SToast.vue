<script setup lang="ts">
import { computed } from 'vue'
import { ToastAction, ToastClose, ToastDescription, ToastRoot, ToastTitle } from 'reka-ui'
import type { ToastActionOptions, ToastObject } from 'reka-ui'
import SButton from './SButton.vue'
import SSpinner from './SSpinner.vue'
import SMotionText from './SMotionText.vue'

const props = withDefaults(defineProps<{
  toast?: ToastObject
  title?: string
  description?: string
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'loading'
  duration?: number
  dismissLabel?: string
  dismissible?: boolean
  action?: ToastActionOptions
  priority?: 'foreground' | 'background'
}>(), { dismissLabel: 'Dismiss notification', dismissible: true })

const open = defineModel<boolean>('open', { default: true })
const tone = computed(() => {
  if (props.tone) return props.tone
  const status = props.toast?.status
  if (status === 'error' || status === 'danger') return 'danger'
  return status === 'success' || status === 'warning' || status === 'loading' ? status : 'neutral'
})
const title = computed(() => props.title ?? props.toast?.title ?? '')
const description = computed(() => props.description ?? props.toast?.description)
const type = computed(() => props.priority ?? (tone.value === 'danger' || tone.value === 'warning' ? 'foreground' : 'background'))
</script>

<template>
  <ToastRoot
    v-slot="timing"
    v-model:open="open"
    :toast="toast"
    :duration="tone === 'loading' ? 0 : duration"
    :type="type"
    class="sy-toast"
    :data-tone="tone"
  >
    <div class="sy-toast__copy">
      <ToastTitle class="sy-toast__title"><SMotionText :value="title" /></ToastTitle>
      <ToastDescription v-if="description" class="sy-toast__description">
        <SMotionText :value="description" />
      </ToastDescription>
      <slot :remaining="timing.remaining" :duration="timing.duration" />
    </div>
    <div class="sy-toast__loading" :data-visible="tone === 'loading' || undefined" aria-hidden="true">
      <SSpinner size="sm" decorative />
    </div>
    <ToastAction v-if="toast?.actionProps || action" as-child :alt-text="action?.altText" :close-on-click="action?.closeOnClick">
      <SButton size="sm" variant="ghost" @click="action?.onClick?.($event)">{{ action?.label ?? toast?.actionProps?.label }}</SButton>
    </ToastAction>
    <ToastClose v-if="dismissible" as-child>
      <SButton size="sm" variant="ghost" class="sy-toast__close" :aria-label="dismissLabel">×</SButton>
    </ToastClose>
  </ToastRoot>
</template>
