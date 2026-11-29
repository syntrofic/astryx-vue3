<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/PreviewStage.tsx

/**
 * @file PreviewStage.vue
 * @input frame generation src, viewport mode, fullscreen flag
 * @output the sandboxed preview iframe inside desktop/phone viewport chrome
 * @position Playground right panel — the stage the preview renders inside.
 *
 * The phone viewport is exactly 402×874 CSS px. Fullscreen strips all chrome.
 * The iframe carries `sandbox="allow-scripts"` in production and adds
 * `allow-same-origin` in dev so vite dev assets resolve inside the frame.
 */
import {computed, onMounted, ref} from 'vue';

const props = defineProps<{
  src: string;
  generation: number;
  viewport: 'desktop' | 'phone';
  fullscreen: boolean;
  resizing: boolean;
}>();
const emit = defineEmits<{
  (e: 'frame-load'): void;
  (e: 'frame-mounted', el: HTMLIFrameElement): void;
}>();

const iframeEl = ref<HTMLIFrameElement | null>(null);

function setRef(el: HTMLIFrameElement | null) {
  iframeEl.value = el;
}

// The ref callback fires while the subtree is detached (no contentWindow
// yet); at the stage's own mount the iframe is connected, so the window
// exists. The composable additionally retries, so either ordering works.
onMounted(() => {
  if (iframeEl.value) {
    emit('frame-mounted', iframeEl.value);
  }
});

const sandbox = computed(() =>
  import.meta.env.DEV ? 'allow-scripts allow-same-origin' : 'allow-scripts',
);
</script>

<template>
  <div
    class="pg-preview-stage"
    :class="{
      'pg-preview-stage--fullscreen': props.fullscreen,
      'pg-preview-stage--phone': props.viewport === 'phone' && !props.fullscreen,
    }">
    <div
      class="pg-preview-viewport"
      :class="{'pg-preview-viewport--phone': props.viewport === 'phone' && !props.fullscreen}">
      <iframe
        :ref="setRef"
        :key="generation"
        :src="src"
        :sandbox="sandbox"
        title="Playground preview"
        class="pg-preview-iframe"
        :style="{pointerEvents: resizing ? 'none' : 'auto'}"
        @load="emit('frame-load')" />
    </div>
  </div>
</template>

<style scoped>
.pg-preview-stage {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--astryx-spacing-4, 1rem);
  overflow: hidden;
}

.pg-preview-stage--fullscreen {
  padding: 0;
}

.pg-preview-viewport {
  width: 100%;
  height: 100%;
  min-height: 0;
}

.pg-preview-viewport--phone {
  width: 402px;
  height: 874px;
  max-height: 100%;
  margin-inline: auto;
  border-radius: var(--astryx-corner-radius-lg, 0.5rem);
  overflow: hidden;
  box-shadow: 0 0 0 1px var(--astryx-color-border-secondary, rgba(0, 0, 0, 0.1));
}

.pg-preview-iframe {
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
  background: var(--astryx-color-surface-default, #fff);
}
</style>
