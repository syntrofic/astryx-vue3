<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/components/TemplateThumbnail.tsx.

/**
 * @file TemplateThumbnail.vue
 * @input Template slug, crop aspect ratio, render width, tile visibility and
 *   measured tile size.
 * @output Renders a scaled live template preview inside a gallery tile: the
 *   ported Vue template renders at `renderWidth` (gallery passes 1440) inside
 *   a normalized viewport and is shrunk into the tile with a CSS transform.
 * @position Client-side live preview for template gallery cards.
 *
 * Behavior mirrored from upstream:
 * - The tile renders nothing until it intersects the viewport (zero root
 *   margin); scrolling it out releases the render again.
 * - The template chunk is preloaded once visible; a skeleton covers the tile
 *   until the chunk is ready, so the preview never flashes half-mounted.
 * - Templates render inside the neutral theme, in the site's light/dark mode.
 *
 * Approximation (documented in the WS5 report): upstream schedules thumbnail
 * renders through a shared sequential queue and idle-time prefetch gates.
 * Vue commits are synchronous once the async chunk is loaded, so the queue
 * is replaced by direct visibility-driven rendering; the visual result is
 * identical.
 */
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue';
import {Theme} from '@syntrofic/core/theme';
import {Skeleton} from '@syntrofic/core/Skeleton';
import {neutralTheme} from '@syntrofic/theme-neutral/built';
import {getTemplateComponent, isTemplateLoaded, preloadTemplate} from './components/templates/templateComponents';
import {useSiteMode} from './components/templates/useSiteMode';

const FIXED_SCALE = 0.5;

const props = withDefaults(defineProps<{
  slug: string;
  /** Crop window aspect ratio (CSS aspect-ratio). Defaults to '16/10'. */
  aspectRatio?: string;
  /**
   * Width (px) to render the template at before scaling it to fit the tile.
   * Default (undefined) renders at 2× the tile width (scale 0.5) — a zoomed-in
   * slice. Pass a desktop width (e.g. 1440) to render the FULL page composition
   * and shrink it to fit, so the whole page shows rather than a top-left corner.
   */
  renderWidth?: number;
  /**
   * Override the container's corner radius (CSS border-radius). Pass '0' when the
   * thumbnail is already framed/clipped by a rounded parent.
   */
  borderRadius?: string;
}>(), {
  aspectRatio: undefined,
  renderWidth: undefined,
  borderRadius: undefined,
});

const mode = useSiteMode();
const containerEl = ref<HTMLDivElement | null>(null);
const tileWidth = ref(0);
const isVisible = ref(false);
const isRenderReady = ref(false);

const component = computed(() => getTemplateComponent(props.slug));

// Render width: a fixed desktop width (full-page miniature) when provided,
// else 2× the tile width (the legacy zoomed-in slice).
const renderWidth = computed(() =>
  props.renderWidth != null ? props.renderWidth : tileWidth.value / FIXED_SCALE,
);
// Scale so the rendered width fits the tile width.
const scale = computed(() =>
  renderWidth.value > 0 ? tileWidth.value / renderWidth.value : FIXED_SCALE,
);

let intersection: IntersectionObserver | undefined;
let resize: ResizeObserver | undefined;
let cancelled = false;

// Syncs visibility and the template chunk download with the page scroll.
// A visible tile starts its import at once; when the scroll leaves the tile
// the preview releases again (upstream resets the committed render too).
watch(isVisible, visible => {
  if (!visible) {
    isRenderReady.value = false;
    return;
  }
  if (isTemplateLoaded(props.slug)) {
    isRenderReady.value = true;
    return;
  }
  preloadTemplate(props.slug).then(loaded => {
    if (!cancelled && loaded && isVisible.value) {
      isRenderReady.value = true;
    }
  });
});

watch(() => props.slug, () => {
  isRenderReady.value = false;
  if (isVisible.value) {
    preloadTemplate(props.slug).then(loaded => {
      if (!cancelled && loaded && isVisible.value) {
        isRenderReady.value = true;
      }
    });
  }
});

onMounted(() => {
  const el = containerEl.value;
  if (!el) return;
  const measure = () => {
    tileWidth.value = el.offsetWidth;
  };
  measure();
  if (typeof ResizeObserver !== 'undefined') {
    resize = new ResizeObserver(measure);
    resize.observe(el);
  }
  if (typeof IntersectionObserver === 'undefined') {
    isVisible.value = true;
  } else {
    intersection = new IntersectionObserver(
      entries => {
        isVisible.value = entries.some(entry => entry.isIntersecting);
      },
      {rootMargin: '0px'},
    );
    intersection.observe(el);
  }
});

onBeforeUnmount(() => {
  cancelled = true;
  intersection?.disconnect();
  resize?.disconnect();
});

const containerStyle = computed(() => ({
  ...(props.aspectRatio ? {aspectRatio: props.aspectRatio} : {}),
  ...(props.borderRadius ? {borderRadius: props.borderRadius} : {}),
}));

const scalerStyle = computed(() => ({
  width: `${renderWidth.value}px`,
  height: `${100 / scale.value}%`,
  transform: `scale(${scale.value})`,
}));
</script>

<template>
  <div
    ref="containerEl"
    class="tpl-thumbnail"
    :style="containerStyle"
    inert>
    <template v-if="tileWidth > 0 && isVisible">
      <div v-if="isRenderReady && component" class="tpl-thumbnail__scaler" :style="scalerStyle">
        <Theme :theme="neutralTheme" :mode="mode">
          <div class="tpl-preview-viewport tpl-preview-still">
            <component :is="component" />
          </div>
        </Theme>
      </div>
      <div v-else class="tpl-thumbnail__skeleton">
        <Skeleton width="100%" height="100%" />
      </div>
    </template>
  </div>
</template>

<style>
/* Upstream stylex `styles.container` / `styles.scaler` / `styles.skeleton`. */
.tpl-thumbnail {
  width: 100%;
  aspect-ratio: 16/10;
  overflow: hidden;
  position: relative;
  border-radius: var(--radius-container);
  /* Templates render transparent (content-only, no AppShell), so the
     thumbnail host supplies the page background — use the app surface color. */
  background-color: var(--color-background-surface);
  content-visibility: auto;
  contain-intrinsic-size: auto 300px 187px;
}
.tpl-thumbnail__scaler {
  position: absolute;
  top: 0;
  left: 0;
  transform-origin: top left;
  pointer-events: none;
  overflow: hidden;
}
.tpl-thumbnail__skeleton {
  width: 100%;
  height: 100%;
}
</style>
