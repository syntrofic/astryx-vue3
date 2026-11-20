<script setup lang="ts">
import { useNativeUI } from '../context'
import type { NativeSurfaceMaterial } from '../theme'
import SNativeSurface from './SNativeSurface.vue'
import SNativeText from './SNativeText.vue'

defineProps<{ title?: string; description?: string; tone?: 'base' | 'muted' | 'sage' | 'blue'; padding?: number; material?: NativeSurfaceMaterial }>()
const { theme } = useNativeUI()
</script>

<template>
  <SNativeSurface :tone="tone" :padding="padding" :radius="theme.geometry.radiusLg" :material="material">
    <template v-if="$slots.background" #background="state"><slot name="background" v-bind="state" /></template>
    <StackLayout v-if="$slots.media" :marginBottom="theme.geometry.space3">
      <slot name="media" />
    </StackLayout>
    <StackLayout v-if="$slots.header || title || description" :marginBottom="$slots.default || $slots.footer ? theme.geometry.space2 : 0">
      <slot name="header">
        <SNativeText v-if="title" :text="title" size="title" heading />
        <SNativeText v-if="description" :text="description" tone="muted" size="caption" />
      </slot>
    </StackLayout>
    <slot />
    <StackLayout v-if="$slots.footer" :marginTop="theme.geometry.space3">
      <slot name="footer" />
    </StackLayout>
  </SNativeSurface>
</template>
