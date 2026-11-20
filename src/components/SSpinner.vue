<script setup lang="ts">
withDefaults(defineProps<{
  label?: string
  size?: 'sm' | 'md' | 'lg'
  decorative?: boolean
}>(), { label: 'Loading', size: 'md' })
</script>

<template>
  <span class="sy-spinner" :data-size="size" :role="decorative ? undefined : 'status'" :aria-hidden="decorative || undefined">
    <span class="sy-spinner__ring" aria-hidden="true"></span>
    <span v-if="!decorative" class="sy-visually-hidden">{{ label }}</span>
  </span>
</template>
