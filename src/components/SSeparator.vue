<script setup lang="ts">
withDefaults(defineProps<{ orientation?: 'horizontal' | 'vertical'; decorative?: boolean }>(), {
  orientation: 'horizontal',
})
</script>

<template>
  <div
    class="sy-separator"
    :data-orientation="orientation"
    :role="decorative ? undefined : 'separator'"
    :aria-orientation="decorative ? undefined : orientation"
    :aria-hidden="decorative || undefined"
  />
</template>
