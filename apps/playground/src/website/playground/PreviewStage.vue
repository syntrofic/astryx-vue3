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
import {Card} from '@syntrofic/core/Card';
import {Center} from '@syntrofic/core/Center';

const props = defineProps<{
  src: string;
  generation: number;
  viewport: 'desktop' | 'phone';
  fullscreen: boolean;
  resizing: boolean;
  /** Mobile: the card fills the panel edge to edge (upstream isFullBleed). */
  fullBleed?: boolean;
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

// Upstream PreviewStage: phone frame is 402×874; full-bleed / fullscreen never
// use the phone frame.
const PHONE_WIDTH = 402;
const PHONE_HEIGHT = 874;
const isPhone = computed(() => !props.fullscreen && !props.fullBleed && props.viewport === 'phone');
const cardSize = computed(() => ({
  width: isPhone.value ? `${PHONE_WIDTH}px` : '100%',
  height: isPhone.value ? `${PHONE_HEIGHT}px` : '100%',
}));

const sandbox = computed(() =>
  import.meta.env.DEV ? 'allow-scripts allow-same-origin' : 'allow-scripts',
);
</script>

<template>
  <Center
    :axis="isPhone ? 'both' : 'horizontal'"
    class="pg-preview-area"
    :class="{
      'pg-preview-area--full-bleed': props.fullBleed && !props.fullscreen,
      'pg-preview-area--fullscreen': props.fullscreen,
    }">
    <Card
      :padding="0"
      class="pg-preview-card"
      :class="{
        'pg-preview-card--flat': props.fullscreen || props.fullBleed,
        'pg-preview-card--full-bleed': props.fullBleed && !props.fullscreen,
      }"
      :style="cardSize">
      <iframe
        :ref="setRef"
        :key="generation"
        :src="src"
        :sandbox="sandbox"
        title="Preview"
        class="pg-preview-iframe"
        :class="{'pg-preview-iframe--inert': resizing}"
        @load="emit('frame-load')" />
    </Card>
  </Center>
</template>

<style scoped>
/* Upstream PreviewStage stylex: area / areaFullBleed / fullscreen / card /
 * cardFullscreen / cardFullBleed / iframe / iframeInert. */
.pg-preview-area {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding-inline: var(--spacing-4);
  padding-block-end: var(--spacing-4);
  padding-block-start: 0;
}
.pg-preview-area--full-bleed {
  padding-inline: 0;
  padding-block-end: 0;
  padding-block-start: 0;
}
.pg-preview-area--fullscreen {
  padding-inline: 0;
  padding-block-end: 0;
}
.pg-preview-card {
  max-width: 100%;
  max-height: 100%;
  overflow: hidden;
  transition-property: width, height;
  transition-duration: var(--duration-medium, 410ms);
  transition-timing-function: var(--ease-standard, cubic-bezier(0.24, 1, 0.4, 1));
}
.pg-preview-card--flat {
  border-radius: 0;
  border-width: 0;
  box-shadow: none;
}
.pg-preview-card--full-bleed {
  flex: 1;
  min-height: 0;
  width: 100%;
  height: 100%;
}
.pg-preview-iframe {
  border: none;
  width: 100%;
  height: 100%;
  display: block;
  background-color: transparent;
}
.pg-preview-iframe--inert {
  pointer-events: none;
}
</style>
