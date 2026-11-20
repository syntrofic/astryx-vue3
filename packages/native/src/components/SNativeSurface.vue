<script setup lang="ts">
import { computed } from 'nativescript-vue'
import { useNativeUI } from '../context'

const props = withDefaults(defineProps<{
  tone?: 'base' | 'muted' | 'sage' | 'blue' | 'plain'
  padding?: number
  radius?: number
}>(), { tone: 'base' })
const { theme } = useNativeUI()
const fill = computed(() => {
  const colors = theme.value.colors
  switch (props.tone) {
    case 'muted': return colors.surfaceMuted
    case 'sage': return colors.surfaceSage
    case 'blue': return colors.surfaceBlue
    case 'plain': return 'transparent'
    default: return colors.surface
  }
})
</script>

<template>
  <StackLayout
    :backgroundColor="fill"
    :borderRadius="radius ?? theme.geometry.radiusMd"
    :padding="padding ?? theme.geometry.space4"
  >
    <slot />
  </StackLayout>
</template>
