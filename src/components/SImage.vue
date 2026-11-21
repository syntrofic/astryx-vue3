<script setup lang="ts">
import { ref, watch } from 'vue'
const props = withDefaults(defineProps<{
  src: string; alt: string; width?: number; height?: number; ratio?: number
  fit?: 'contain' | 'cover' | 'fill'; loading?: 'lazy' | 'eager'; caption?: string
}>(), { fit: 'cover', loading: 'lazy' })
const emit = defineEmits<{ load: []; error: [] }>()
const failed = ref(false)
watch(() => props.src, () => { failed.value = false })
</script>
<template>
  <figure class="sy-image" :style="{ maxInlineSize: width ? width + 'px' : undefined }">
    <img v-if="!failed" :src="src" :alt="alt" :width="width" :height="height" :loading="loading"
      :style="{ aspectRatio: ratio, objectFit: fit }" @load="emit('load')" @error="failed = true; emit('error')">
    <div v-else class="sy-image__fallback" :style="{ aspectRatio: ratio }" role="img" :aria-label="alt">
      <slot name="fallback">{{ alt }}</slot>
    </div>
    <figcaption v-if="caption || $slots.caption"><slot name="caption">{{ caption }}</slot></figcaption>
  </figure>
</template>
