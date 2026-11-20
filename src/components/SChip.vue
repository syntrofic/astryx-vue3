<script setup lang="ts">
import type { BadgeTone } from '../types'

withDefaults(defineProps<{
  tone?: BadgeTone
  label?: string
  removable?: boolean
  selected?: boolean
  removeLabel?: string
  disabled?: boolean
}>(), { tone: 'neutral' })
const emit = defineEmits<{ remove: [event: MouseEvent] }>()
</script>

<template>
  <span class="sy-chip" :data-tone="tone" :data-selected="selected || undefined">
    <span><slot>{{ label }}</slot></span>
    <button
      v-if="removable"
      type="button"
      class="sy-chip__remove"
      :disabled="disabled"
      :aria-label="removeLabel ?? (label ? `Remove ${label}` : 'Remove tag')"
      @click.stop="emit('remove', $event)"
    ><span aria-hidden="true">×</span></button>
  </span>
</template>
