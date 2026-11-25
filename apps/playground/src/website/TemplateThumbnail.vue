<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref, type Component} from 'vue';

defineProps<{component: Component}>();

const width = 960;
const height = 640;
const stage = ref<HTMLElement | null>(null);
const visible = ref(false);
const scale = ref(0);
let viewport: IntersectionObserver | undefined;
let resize: ResizeObserver | undefined;

onMounted(() => {
  const el = stage.value;
  if (el == null) return;
  const measure = () => {
    scale.value = Math.min(el.clientWidth / width, el.clientHeight / height);
  };
  measure();
  if (typeof ResizeObserver !== 'undefined') {
    resize = new ResizeObserver(measure);
    resize.observe(el);
  }
  if (typeof IntersectionObserver === 'undefined') {
    visible.value = true;
  } else {
    viewport = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      visible.value = true;
      viewport?.disconnect();
    }, {rootMargin: '150px'});
    viewport.observe(el);
  }
});
onBeforeUnmount(() => {
  viewport?.disconnect();
  resize?.disconnect();
});
</script>

<template>
  <div ref="stage" class="s-template-thumbnail" aria-hidden="true" inert>
    <div v-if="visible" class="s-template-thumbnail__page"
      :style="{width: `${width}px`, height: `${height}px`, transform: `translate(-50%, -50%) scale(${scale})`}">
      <component :is="component" />
    </div>
  </div>
</template>
