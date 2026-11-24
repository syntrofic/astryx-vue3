<script setup lang="ts">
import { computed } from 'vue'
import { layoutDimensions, layoutSize, layoutSpacing, type LayoutDimensions, type LayoutSize } from '../internal/layout-spacing'

type ResponsiveColumns = { minWidth: LayoutSize; max?: number; repeat?: 'fill' | 'fit' }

const props = withDefaults(defineProps<LayoutDimensions & {
  as?: string
  columns?: number | string | ResponsiveColumns
  minColumnWidth?: LayoutSize
  gap?: LayoutSize
  rowGap?: LayoutSize
  columnGap?: LayoutSize
  rowHeight?: number
  align?: 'start' | 'center' | 'end' | 'stretch'
  justify?: 'start' | 'center' | 'end' | 'stretch'
}>(), { as: 'div' })
const columns = computed(() => {
  const responsive: ResponsiveColumns | undefined = typeof props.columns === 'object' && props.columns !== null
    ? props.columns
    : props.minColumnWidth == null ? undefined : { minWidth: props.minColumnWidth, repeat: 'fill' as const }
  if (responsive) {
    const minimum = layoutSize(responsive.minWidth)
    const repeatMode = responsive.repeat === 'fit' ? 'auto-fit' : 'auto-fill'
    if (responsive.max != null && responsive.max > 0) {
      const gap = layoutSpacing(props.columnGap ?? props.gap) ?? '0px'
      const perColumn = `calc((100% - ${responsive.max - 1} * ${gap}) / ${responsive.max})`
      return `repeat(${repeatMode}, minmax(min(100%, max(${minimum}, ${perColumn})), 1fr))`
    }
    return `repeat(${repeatMode}, minmax(min(100%, ${minimum}), 1fr))`
  }
  if (typeof props.columns === 'string') return props.columns
  const count = typeof props.columns === 'number' && Number.isFinite(props.columns) ? Math.max(1, Math.floor(props.columns)) : 1
  return 'repeat(' + count + ', 1fr)'
})
const style = computed(() => ({
  ...layoutDimensions(props), '--sy-grid-columns': columns.value,
  rowGap: layoutSpacing(props.rowGap ?? props.gap), columnGap: layoutSpacing(props.columnGap ?? props.gap),
  gridAutoRows: layoutSize(props.rowHeight), alignItems: props.align, justifyItems: props.justify,
}))
</script>

<template>
  <component :is="as" class="sy-grid" :style="style"><slot /></component>
</template>
