<script setup lang="ts">
import { provide } from 'vue'
import { buttonGroup } from '../internal/button-group'
import type { ButtonSize, ButtonVariant } from '../types'

const props = withDefaults(defineProps<{
  label?: string
  size?: ButtonSize
  variant?: ButtonVariant
  disabled?: boolean
  orientation?: 'horizontal' | 'vertical'
}>(), { orientation: 'horizontal' })
provide(buttonGroup, props)
</script>

<template>
  <div class="sy-button-group" role="group" :aria-label="label" :data-orientation="orientation">
    <slot />
  </div>
</template>
