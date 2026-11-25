<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {
  computed,
  onBeforeUnmount,
  ref,
  useId,
  useTemplateRef,
  watch,
} from 'vue';
import {observeResize} from '@syntrofic/core/utils';
import MediaMarkerPopover from './MediaMarkerPopover.vue';
import {Slider} from '@syntrofic/core/Slider';
import {useLocale, useTranslator} from '@syntrofic/core/i18n';
import {
  formatClock,
  formatSpokenTime,
  useMediaPlaybackTime,
  useMediaPlayerContext,
} from './MediaPlayerContext';
import type {MediaTimeSliderProps, MediaTimelineMarker} from './types';

const props = defineProps<MediaTimeSliderProps>();
const {state, store, scrubTime, holdControls, holdLayer, wakeControls} =
  useMediaPlayerContext('MediaTimeSlider');
const playback = useMediaPlaybackTime();
const t = useTranslator();
const locale = useLocale();
const id = useId();
const root = useTemplateRef<HTMLDivElement>('root');
const slider = useTemplateRef<InstanceType<typeof Slider>>('slider');
const width = ref(0);
const previewX = ref<number | null>(null);
const duration = computed(() =>
  Number.isFinite(state.value.duration) && state.value.duration > 0
    ? state.value.duration
    : 0,
);
const value = computed(() =>
  duration.value
    ? Math.max(0, Math.min(duration.value, scrubTime.value ?? playback.value))
    : 0,
);
const chapters = computed(() =>
  [...(props.chapters ?? [])]
    .filter((chapter) => Number.isFinite(chapter.start))
    .sort((a, b) => a.start - b.start),
);
const travel = computed(() => Math.max(width.value - 20, 0));
const toX = (time: number) =>
  10 +
  (duration.value
    ? Math.min(1, Math.max(0, time / duration.value)) * travel.value
    : 0);
const fromX = (x: number) =>
  travel.value > 0
    ? duration.value * Math.max(0, Math.min(1, (x - 10) / travel.value))
    : 0;
const segments = computed(() => {
  const edges = [
    0,
    ...chapters.value
      .filter((chapter) => chapter.start > 0 && chapter.start < duration.value)
      .map((chapter) => toX(chapter.start)),
    width.value,
  ];
  return edges.slice(0, -1).map((edge, index) => {
    const start = edge + (index ? 1 : 0);
    return {
      start,
      width: Math.max(
        0,
        (edges[index + 1] ?? width.value) - (index + 2 === edges.length ? 0 : 1) - start,
      ),
    };
  });
});
const chapterAt = (time: number) => {
  let found;
  for (const chapter of chapters.value) {
    if (chapter.start <= time) found = chapter;
  }
  return found;
};
const markersAt = (time: number, reach: number) =>
  (props.markers ?? []).filter(
    (marker) => Math.abs(marker.time - time) <= reach,
  );
const markerReach = computed(() =>
  travel.value ? (duration.value * 6) / travel.value : 0,
);
const passiveMarkers = computed(() =>
  (props.markers ?? []).filter((marker) => marker.content == null),
);
const interactiveMarkers = computed(() =>
  (props.markers ?? []).filter((marker) => marker.content != null),
);
const preview = computed(() => {
  const x =
    previewX.value ?? (scrubTime.value == null ? null : toX(value.value));
  if (x == null) return null;
  const time = fromX(x);
  let nearest = markerReach.value;
  let label: string | undefined;
  for (const marker of props.markers ?? []) {
    const distance = Math.abs(marker.time - time);
    if (distance <= nearest) {
      nearest = distance;
      label = marker.label;
    }
  }
  return {x, time, chapter: chapterAt(time)?.title, marker: label};
});
const fill = (position: number, segment: {start: number; width: number}) =>
  `${Math.max(0, Math.min(segment.width, position - segment.start))}px`;
let left: number | undefined;
let hoveredView: Window | undefined;
function dropLeft() {
  left = undefined;
}
function leave() {
  previewX.value = null;
  hoveredView?.removeEventListener('scroll', dropLeft, true);
  hoveredView = undefined;
  dropLeft();
}
function enter(event: PointerEvent) {
  if (event.pointerType === 'touch') return;
  leave();
  const view = root.value?.ownerDocument.defaultView;
  if (view) {
    hoveredView = view;
    view.addEventListener('scroll', dropLeft, {capture: true, passive: true});
  }
}
watch(
  root,
  (node, _, cleanup) => {
    if (!node) return;
    const stop = observeResize(node, () => {
      dropLeft();
      width.value = node.clientWidth;
    });
    cleanup(() => {
      stop();
      leave();
    });
  },
  {flush: 'post'},
);
let pointer = false;
let pointerId: number | undefined;
let pendingTime: number | null = null;
function begin(event: PointerEvent) {
  if (!duration.value || event.button !== 0 || !event.isPrimary) return;
  pointer = true;
  pointerId = event.pointerId;
  holdControls('scrub', true);
}
function change(time: number | [number, number]) {
  if (typeof time !== 'number') return;
  if (pointer) {
    pendingTime = time;
    scrubTime.value = time;
  } else store.actions.seek(time);
}
function finish(commit: boolean) {
  const time = pendingTime;
  pendingTime = null;
  pointer = false;
  pointerId = undefined;
  scrubTime.value = null;
  holdControls('scrub', false);
  if (commit && time != null) store.actions.seek(time);
}
watch(
  root,
  (node, _, cleanup) => {
    const doc = node?.ownerDocument;
    if (!doc) return;
    const release = (event: PointerEvent) => {
      if (event.pointerId === pointerId) {
        queueMicrotask(() => {
          if (pointer && pointerId === event.pointerId) finish(true);
        });
      }
    };
    doc.addEventListener('pointerup', release, true);
    doc.addEventListener('pointercancel', release, true);
    cleanup(() => {
      doc.removeEventListener('pointerup', release, true);
      doc.removeEventListener('pointercancel', release, true);
    });
  },
  {flush: 'post'},
);
function keySeek(event: KeyboardEvent) {
  if (
    !(event.target as Element | null)?.matches?.('[role="slider"]') ||
    event.metaKey ||
    event.altKey ||
    event.ctrlKey ||
    !duration.value
  )
    return;
  const offsets: Record<string, number> = {
    ArrowLeft: -5,
    ArrowDown: -5,
    ArrowRight: 5,
    ArrowUp: 5,
    PageDown: -10,
    PageUp: 10,
  };
  const offset = offsets[event.key];
  if (offset === undefined) return;
  event.preventDefault();
  event.stopPropagation();
  store.actions.seekBy(offset);
  wakeControls();
}
function format(time: number) {
  let result = t('@astryx.mediaPlayer.timeValue', {
    current: formatSpokenTime(time, locale.value),
    duration: formatSpokenTime(duration.value, locale.value),
  });
  const contexts = [
    chapterAt(time)?.title,
    ...markersAt(time, Math.max(markerReach.value, 2.5))
      .sort((a, b) => a.time - b.time)
      .map((marker) => marker.label),
  ];
  for (const context of contexts)
    if (context)
      result = t('@astryx.mediaPlayer.timeValueContext', {
        value: result,
        context,
      });
  return result;
}
const markerKey = (marker: MediaTimelineMarker) =>
  `${marker.time}-${marker.label}`;
function markerOpen(marker: MediaTimelineMarker, open: boolean) {
  holdLayer(`${id}-${markerKey(marker)}`, open);
}
function move(event: PointerEvent) {
  if (event.pointerType === 'touch' || !duration.value || !root.value) return;
  left ??= root.value.getBoundingClientRect().left;
  previewX.value = event.clientX - left;
}
onBeforeUnmount(() => {
  leave();
  if (pointer) finish(false);
});
defineExpose({
  el: computed(() => slider.value?.el ?? null),
  focus: () => slider.value?.focus(),
});
</script>

<template>
  <div
    ref="root"
    class="astryx-media-time-slider"
    :class="className"
    dir="ltr"
    :style="[xstyle, style]"
    @pointerenter="enter"
    @pointermove="move"
    @pointerleave="leave"
    @keydown.capture="keySeek"
  >
    <div
      class="astryx-media-time-slider__paint"
      :class="{'astryx-media-time-slider__paint--disabled': !duration}"
      aria-hidden="true"
    >
      <span
        v-for="segment in segments"
        :key="segment.start"
        class="astryx-media-time-slider__segment"
        :style="{left: `${segment.start}px`, width: `${segment.width}px`}"
      >
        <span
          class="astryx-media-time-slider__buffer"
          :style="{
            width: fill(
              state.bufferedEnd > 0 ? toX(state.bufferedEnd) : 0,
              segment,
            ),
          }"
        />
        <span
          class="astryx-media-time-slider__played"
          :style="{width: fill(toX(value), segment)}"
        />
      </span>
      <span
        v-for="marker in duration ? passiveMarkers : []"
        :key="markerKey(marker)"
        data-media-marker=""
        class="astryx-media-time-slider__dot"
        :style="{left: `${toX(marker.time)}px`}"
      />
      <span
        class="astryx-media-time-slider__thumb"
        :style="{left: `${toX(value)}px`}"
      />
      <span
        v-if="preview"
        class="astryx-media-time-slider__preview"
        :style="{left: `${preview.x}px`}"
      >
        <span class="astryx-media-time-slider__preview-time">{{
          formatClock(preview.time, duration >= 3600)
        }}</span>
        <span
          v-if="preview.chapter != null"
          class="astryx-media-time-slider__preview-line"
          >{{ preview.chapter }}</span
        >
        <span
          v-if="preview.marker != null"
          class="astryx-media-time-slider__preview-line"
          >{{ preview.marker }}</span
        >
      </span>
    </div>
    <div class="astryx-media-time-slider__input" @pointerdown.capture="begin">
      <Slider
        ref="slider"
        :label="t('@astryx.mediaPlayer.seek')"
        is-label-hidden
        :min="0"
        :max="duration || 1"
        :step="0.01"
        :value="value"
        :is-disabled="!duration"
        value-display="none"
        :format-value="format"
        width="100%"
        :on-change="change"
        :on-change-end="() => finish(true)"
      />
    </div>
    <div
      v-if="duration && interactiveMarkers.length"
      class="astryx-media-time-slider__marker-buttons"
    >
      <MediaMarkerPopover
        v-for="marker in interactiveMarkers"
        :key="markerKey(marker)"
        :marker="marker"
        :x="toX(marker.time)"
        @press="store.actions.seek(marker.time)"
        @open-change="(open) => markerOpen(marker, open)"
      />
    </div>
  </div>
</template>

<style>
@layer astryx-base {
  .astryx-media-time-slider {
    position: relative;
    flex: 1;
    min-width: 0;
    width: 100%;
  }
  .astryx-media-time-slider__paint {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .astryx-media-time-slider__segment {
    position: absolute;
    top: 50%;
    height: 4px;
    translate: 0 -50%;
    overflow: hidden;
    border-radius: var(--radius-full);
    background: var(--media-timeline-track, var(--color-track));
  }
  .astryx-media-time-slider__buffer,
  .astryx-media-time-slider__played {
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
  }
  .astryx-media-time-slider__buffer {
    background: color-mix(in srgb, var(--color-accent) 40%, transparent);
  }
  .astryx-media-time-slider__played {
    background: var(--color-accent);
  }
  .astryx-media-time-slider__dot,
  .astryx-media-time-slider__thumb,
  .astryx-media-time-slider__marker {
    position: absolute;
    top: 50%;
    translate: -50% -50%;
  }
  .astryx-media-time-slider__paint--disabled {
    opacity: 0.5;
  }
  .astryx-media-time-slider__thumb {
    width: 20px;
    height: 20px;
    border-radius: var(--radius-full);
    background: var(--color-accent);
  }
  .astryx-media-time-slider__dot {
    width: 6px;
    height: 6px;
    border-radius: var(--radius-full);
    background: var(--color-text-primary);
    box-shadow: 0 0 0 2px var(--color-background-surface);
  }
  .astryx-media-time-slider__marker-buttons {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .astryx-media-time-slider__marker {
    display: flex;
    pointer-events: var(--_media-controls-pointer-events, auto);
    --_media-marker-fill: var(--color-text-primary);
    --_media-marker-ring: var(--color-background-surface);
  }
  .astryx-media-time-slider__marker-button {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border: 0;
    border-radius: var(--radius-full);
    background: transparent;
    cursor: pointer;
  }
  .astryx-media-time-slider__marker-content {
    display: contents;
  }
  .astryx-media-time-slider__marker-dot {
    width: 6px;
    height: 6px;
    border-radius: var(--radius-full);
    background: var(--_media-marker-fill);
    box-shadow: 0 0 0 2px var(--_media-marker-ring);
  }
  .astryx-media-time-slider__input {
    display: contents;
    --color-track: transparent;
    --color-accent: transparent;
  }
  .astryx-media-time-slider__input .astryx-slider-track,
  .astryx-media-time-slider__input .astryx-slider__filled,
  .astryx-media-time-slider__input .astryx-slider-thumb {
    background: transparent;
    box-shadow: none;
  }
  .astryx-media-time-slider__preview {
    position: absolute;
    bottom: calc(100% + var(--spacing-2));
    translate: -50% 0;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    white-space: nowrap;
    max-width: 240px;
    border-radius: var(--radius-container);
    padding-block: var(--spacing-1);
    padding-inline: var(--spacing-2);
    background: var(--color-text-primary);
    color: var(--color-background-surface);
    font-family: var(--font-family-body);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
  }
  .astryx-media-time-slider__preview-time {
    font-variant-numeric: tabular-nums;
  }
  .astryx-media-time-slider__preview-line {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
</style>
