<script setup lang="ts">
withDefaults(defineProps<{
  loading?: boolean
  shape?: 'line' | 'block' | 'circle'
  width?: string
  height?: string
  animated?: boolean
}>(), { loading: true, shape: 'block', animated: true })
</script>

<template>
  <div
    class="sy-skeleton"
    :data-loading="loading || undefined"
    :data-shape="shape"
    :data-animated="animated || undefined"
    :aria-busy="loading || undefined"
    :style="{ '--sy-skeleton-width': width, '--sy-skeleton-height': height }"
  >
    <div v-if="$slots.default" class="sy-skeleton__content" :inert="loading || undefined"><slot /></div>
    <span class="sy-skeleton__cover" aria-hidden="true"></span>
  </div>
</template>
