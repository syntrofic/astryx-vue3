<script setup lang="ts">
import { computed, useTemplateRef, watchPostEffect, ref } from 'vue'

const props = withDefaults(defineProps<{
  src?: string
  srcset?: string
  sizes?: string
  alt?: string
  name?: string
  initials?: string
  size?: 'sm' | 'md' | 'lg'
}>(), { size: 'md' })

const image = useTemplateRef<HTMLImageElement>('image')
const displayed = ref<HTMLImageElement | null>(null)
const label = computed(() => props.alt ?? props.name ?? '')
const fallback = computed(() => props.initials ?? Array.from(props.name ?? label.value).slice(0, 2).join(''))
const visible = computed(() => Boolean(image.value && displayed.value === image.value))

function load(event: Event) {
  const node = event.currentTarget as HTMLImageElement
  if (node === image.value) displayed.value = node
}

function fail(event: Event) {
  if (event.currentTarget === image.value) displayed.value = null
}

watchPostEffect(() => {
  const node = image.value
  if (node?.complete && node.naturalWidth > 0) displayed.value = node
})
</script>

<template>
  <span
    class="sy-avatar"
    :data-size="size"
    :data-loaded="visible || undefined"
    :role="label ? 'img' : undefined"
    :aria-label="label || undefined"
    :aria-hidden="!label || undefined"
  >
    <span class="sy-avatar__fallback" aria-hidden="true"><slot>{{ fallback }}</slot></span>
    <img
      v-if="src || srcset"
      :key="`${src}\n${srcset}`"
      ref="image"
      alt=""
      aria-hidden="true"
      :src="src"
      :srcset="srcset"
      :sizes="sizes"
      @load="load"
      @error="fail"
    >
  </span>
</template>
