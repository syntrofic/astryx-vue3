<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Lab PageControl v0.7.17 (MIT).
import {getTestId} from '../internal/testId';
import {computed, mergeProps, ref, shallowRef, useAttrs, useTemplateRef, watch, type ComponentPublicInstance} from 'vue';
import {useTranslator} from '@syntrofic/core/i18n';
import {isRtlElement, touchHitAreaStyles, useTouchHitArea, useTouchPresentation} from '@syntrofic/core/internal/touch';
import {themeProps, toStyle} from '@syntrofic/core/utils';
import type {PageControlProps} from './PageControl.types';
import {BOX, PITCH, SWITCH, clampPage, croppedRowOffset, indicatorSize, pageControlLayout, renderedPages, windowFor} from './pageControlModel';
import {pageControl as metrics} from './pageControlTable';
import {usePageControlTouch} from './usePageControlTouch';

defineOptions({inheritAttrs: false});
const props = defineProps<PageControlProps>();
const emit = defineEmits<{change: [page: number]; 'update:page': [page: number]}>();
const attrs = useAttrs();
const translate = useTranslator();
const el = shallowRef<HTMLDivElement | null>(null);
const strip = useTemplateRef<HTMLSpanElement>('strip');
defineExpose({el});

const pages = computed(() => Number.isFinite(props.totalPages) ? Math.max(0, Math.floor(props.totalPages)) : 0);
const current = computed(() => Number.isFinite(props.page) ? clampPage(props.page - 1, pages.value) : 0);
const visible = computed(() => pages.value > 0 && !(props.hidesForSinglePage && pages.value === 1));
const layout = computed(() => pageControlLayout(pages.value));
const presentation = useTouchPresentation();
const isTouch = computed(() => presentation.value.isTouch);
const windowStart = ref(windowFor(pages.value, 0, current.value));
const interacting = ref(false);
const scrubbing = ref(false);
const hitAreaRef = useTouchHitArea(() => !scrubbing.value);

function attach(node: Element | ComponentPublicInstance | null) {
  el.value = node as HTMLDivElement | null;
  hitAreaRef(node);
}

watch([pages, current, isTouch], ([count, page, touch]) => {
  if (touch) windowStart.value = windowFor(count, windowStart.value, page);
}, {flush: 'sync'});

const touch = usePageControlTouch({
  root: el, strip, pages, current, windowStart, isTouch, interacting, scrubbing,
  onChange(next) {
    emit('update:page', next);
    emit('change', next);
  },
});

const dotScale = metrics.indicatorSize / BOX;
const dots = computed(() => {
  const [first, last] = isTouch.value && layout.value.isWindowed
    ? renderedPages(pages.value, windowStart.value)
    : [0, pages.value];
  return Array.from({length: last - first}, (_, index) => first + index);
});
const inactiveAlpha = Math.max(metrics.otherIndicatorAlpha, 0.48);
const stripStyle = computed(() => {
  const view = layout.value;
  const fullRow = pages.value * PITCH - metrics.indicatorSpacing;
  const span = isTouch.value
    ? view.rowWidth
    : Math.min(fullRow, view.width - 2 * metrics.horizontalPadding);
  return {
    insetInlineStart: `${(view.width - span) / 2}px`,
    '--_page-control-rest': `${isTouch.value ? windowStart.value * PITCH : croppedRowOffset(pages.value, current.value)}px`,
  };
});
function dotStyle(page: number) {
  const unselected = interacting.value ? metrics.interactingOtherIndicatorAlpha : inactiveAlpha;
  const scale = isTouch.value ? indicatorSize(pages.value, windowStart.value, page) / BOX : dotScale;
  return {
    insetInlineStart: `${page * PITCH - (BOX - metrics.indicatorSize) / 2}px`,
    top: `${(metrics.height - BOX) / 2}px`,
    width: `${BOX}px`,
    height: `${BOX}px`,
    '--_page-control-scale': String(scale),
    opacity: page === current.value ? metrics.currentIndicatorAlpha : unselected,
  };
}

function handleKey(event: KeyboardEvent) {
  // The caller may consume the key before PageControl adjusts the page.
  const handlers = [attrs.onKeydown, props.onKeyDown].flat();
  for (const handler of handlers) {
    if (typeof handler === 'function') handler(event);
    if (event.defaultPrevented) return;
  }
  const forward = isRtlElement(el.value) ? -1 : 1;
  const targets: Record<string, number> = {
    ArrowRight: current.value + forward,
    ArrowLeft: current.value - forward,
    ArrowUp: current.value + 1,
    ArrowDown: current.value - 1,
    Home: 0,
    End: pages.value - 1,
  };
  const next = targets[event.key];
  if (typeof next !== 'number') return;
  event.preventDefault();
  touch.request(clampPage(next, pages.value), 'other');
}

function forwardedAttrs() {
  const {onKeydown: _keydown, onKeyDown: _keyDown, ...rest} = attrs;
  return mergeProps(rest, themeProps('page-control'));
}
</script>

<template>
  <div v-if="visible" :ref="attach" v-bind="forwardedAttrs()"
    :class="[className, {'astryx-page-control--cropped': !isTouch}, isTouch && touchHitAreaStyles.layer]"
    :style="[toStyle(xstyle), style, {
      width: layout.width + 'px', height: metrics.height + 'px',
      '--_page-control-switch': isTouch ? SWITCH : 'none',
    }]"
    :data-testid="getTestId(props)" :data-touch="isTouch || undefined"
    :data-interacting="interacting || undefined"
    role="slider" tabindex="0" aria-orientation="horizontal"
    :aria-label="label ?? translate('@astryx.pagination.pageIndicators')"
    :aria-valuemin="1" :aria-valuemax="pages" :aria-valuenow="current + 1"
    :aria-valuetext="translate('@astryx.pagination.pageOfTotal', {current: current + 1, total: pages})"
    @keydown="handleKey">
    <span ref="strip" class="astryx-page-control__strip" aria-hidden="true" :style="stripStyle">
      <span v-for="dot in dots" :key="dot" :data-page="dot" class="astryx-page-control__dot" :style="dotStyle(dot)" />
    </span>
  </div>
</template>

<style>
@layer astryx-base {
  .astryx-page-control {
    position: relative;
    display: inline-block;
    box-sizing: border-box;
    flex-shrink: 0;
    vertical-align: middle;
    cursor: default;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
    outline: none;
  }
  .astryx-page-control:focus-visible {
    outline: var(--focus-outline-width) var(--focus-outline-style) var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }
  .astryx-page-control--cropped { overflow: hidden; }
  .astryx-page-control[data-touch]::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 9999px;
    background-color: var(--color-overlay-pressed);
    pointer-events: none;
    opacity: 0;
    transition: var(--_page-control-platter-transition, var(--_page-control-switch));
  }
  .astryx-page-control[data-interacting]::before { opacity: 1; }
  .astryx-page-control__strip {
    position: absolute;
    inset-block: 0;
    width: 0;
    pointer-events: none;
    translate: calc(-1 * var(--_page-control-rest, 0px)) 0;
  }
  .astryx-page-control__strip:dir(rtl) { translate: var(--_page-control-rest, 0px) 0; }
  .astryx-page-control__dot {
    position: absolute;
    border-radius: 50%;
    background-color: var(--color-text-primary);
    scale: var(--_page-control-scale, 1);
    transition: var(--_page-control-switch);
  }
}
</style>
