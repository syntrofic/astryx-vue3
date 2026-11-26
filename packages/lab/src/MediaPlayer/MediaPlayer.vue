<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, mergeProps, onBeforeUnmount, provide, ref, shallowRef, useAttrs, useTemplateRef, watch} from 'vue';
import {isElement, isHTMLElement, useAnnounce} from '@syntrofic/core/composables';
import {useLocale, useTranslator} from '@syntrofic/core/i18n';
import {useInteractionModalityTracking} from '@syntrofic/core/internal/touch';
import {composeEventHandlers, focusOutlineProps, themeProps, toStyle} from '@syntrofic/core/utils';
import {DEFAULT_PLAYBACK_RATES, formatSpokenTime, MARKER_CONTENT_ATTRIBUTE, mediaContext, type MediaPlayerContextValue} from './MediaPlayerContext';
import {createMediaStore} from './mediaStore';
import type {MediaPlayerProps} from './types';

defineOptions({inheritAttrs: false});
const props = defineProps<MediaPlayerProps>();
const attrs = useAttrs();
const root = useTemplateRef<HTMLDivElement>('root');
const element = shallowRef<HTMLMediaElement | null>(null);
const store = createMediaStore();
const state = shallowRef(store.getState());
const t = useTranslator();
const locale = useLocale();
const announce = useAnnounce({hasReplace: true});
const modality = useInteractionModalityTracking();
const scrubTime = ref<number | null>(null);
const idle = ref(false);
const layerOpen = ref(false);
const playing = computed(() => !state.value.isPaused && !state.value.isEnded);
const controlsVisible = computed(() => !playing.value || !idle.value);
const holds = new Set<string>();
const layers = new Set<string>();
let timer: ReturnType<typeof setTimeout> | undefined;
let touch = false;
let disposed = false;
const focusStyle = focusOutlineProps.focusVisible();
const shortcutInputTypes = new Set(['button', 'checkbox', 'radio', 'range', 'reset', 'submit']);
const isNode = (value: unknown): value is Node =>
  typeof value === 'object' && value != null && typeof (value as Node).nodeType === 'number';

const stop = store.subscribe(() => {
  const previous = state.value;
  const next = store.getState();
  state.value = next;
  if (previous.isPaused && !next.isPaused) props.onPlay?.();
  if (!previous.isPaused && next.isPaused && !next.isEnded) props.onPause?.();
  if (!previous.isEnded && next.isEnded) props.onEnded?.();
  if (!previous.error && next.error) {
    announce(t('@astryx.mediaPlayer.error'), 'assertive');
    props.onError?.(next.error);
  }
});
watch(root, (node, _, cleanup) => {
  store.attachContainer(node);
  if (node) cleanup(modality.ref(node));
}, {flush: 'post'});
// Metadata can already be available when a server-rendered media element
// hydrates. Keep the initial readout stable until its siblings hydrate too.
watch(element, node => store.attachMedia(node), {flush: 'post'});
watch(playing, active => { if (active) scheduleIdle(); else clearTimeout(timer); });
onBeforeUnmount(() => { disposed = true; clearTimeout(timer); stop(); store.attachMedia(null); store.attachContainer(null); });

function scheduleIdle() {
  clearTimeout(timer);
  if (!disposed && !touch && playing.value && holds.size === 0) timer = setTimeout(() => { idle.value = true; }, 2000);
}
function wakeControls() {
  touch = false;
  idle.value = false;
  scheduleIdle();
}
function holdControls(hold: string, active: boolean) {
  if (active) {
    holds.add(hold);
    clearTimeout(timer);
    idle.value = false;
  } else if (holds.delete(hold)) scheduleIdle();
}
const context: MediaPlayerContextValue = {
  store, state, element, root, controlsVisible, layerOpen, scrubTime, holdControls, wakeControls,
  holdLayer(id, open) {
    if (open) layers.add(id); else layers.delete(id);
    layerOpen.value = layers.size > 0;
    holdControls('menu', layerOpen.value);
  },
  toggleControls() {
    clearTimeout(timer);
    if (!playing.value) idle.value = false;
    else if (!holds.size) idle.value = !idle.value;
  },
  focusPlayer() { root.value?.focus({preventScroll: true}); },
};
provide(mediaContext, context);

function onKeydownInternal(event: KeyboardEvent) {
  wakeControls();
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
  const target = event.target;
  if (!isElement(target)) return;
  if (target.closest(`[${MARKER_CONTENT_ATTRIBUTE}]`)) return;
  if (isHTMLElement(target) && (
    target.isContentEditable ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT' ||
    (target.tagName === 'INPUT' && !shortcutInputTypes.has((target as HTMLInputElement).type))
  )) return;
  const onSlider = target.matches('[role="slider"], input[type="range"]');
  const onControl = target.closest('button, a[href], [role="menuitem"]') != null;
  const info = state.value;
  const actions = store.actions;
  const hasDuration = Number.isFinite(info.duration) && info.duration > 0;
  const time = () => announce(formatSpokenTime(store.getState().currentTime, locale.value));
  function seek(offset: number) {
    if (hasDuration) { actions.seekBy(offset); time(); }
  }
  function volume(direction: 1 | -1) {
    if (!info.canSetVolume) return;
    const next = Math.min(1, Math.max(0, Math.round((info.isMuted ? 0 : info.volume) * 100 + direction * 5) / 100));
    actions.setVolume(next);
    announce(t('@astryx.mediaPlayer.announceVolume', {percent: new Intl.NumberFormat(locale.value, {style: 'percent'}).format(next)}));
  }
  switch (event.key.toLowerCase()) {
    case ' ': if (onControl || onSlider) return; actions.togglePaused(); break;
    case 'k': actions.togglePaused(); break;
    case 'm':
      actions.toggleMuted();
      announce(t(store.getState().isMuted ? '@astryx.mediaPlayer.announceMuted' : '@astryx.mediaPlayer.announceUnmuted'));
      break;
    case 'f': if (!info.canFullscreen) return; actions.toggleFullscreen(); break;
    case 'c':
      if (!info.textTracks.length) return;
      actions.toggleCaptions();
      announce(t(store.getState().activeTextTrackId == null ? '@astryx.mediaPlayer.announceCaptionsOff' : '@astryx.mediaPlayer.announceCaptionsOn'));
      break;
    case 'arrowleft': if (onSlider) return; seek(-5); break;
    case 'arrowright': if (onSlider) return; seek(5); break;
    case 'j': seek(-10); break;
    case 'l': seek(10); break;
    case 'arrowup': if (onSlider) return; volume(1); break;
    case 'arrowdown': if (onSlider) return; volume(-1); break;
    case '<':
    case '>': {
      const rates = DEFAULT_PLAYBACK_RATES;
      const found = rates.findIndex(rate => rate >= info.playbackRate);
      const index = found < 0 ? rates.length - 1 : found;
      const next = rates[Math.max(0, Math.min(rates.length - 1, index + (event.key === '>' ? 1 : -1)))] ?? info.playbackRate;
      actions.setPlaybackRate(next);
      announce(t('@astryx.mediaPlayer.announceSpeed', {rate: new Intl.NumberFormat(locale.value, {maximumFractionDigits: 2}).format(next)}));
      break;
    }
    default:
      if (!hasDuration || onSlider || !/^\d$/.test(event.key)) return;
      actions.seek(info.duration * Number(event.key) / 10);
      time();
  }
  event.preventDefault();
}
function onDown(event: PointerEvent) {
  if (event.pointerType === 'touch') { touch = true; clearTimeout(timer); }
  else wakeControls();
}
function onFocus(event: FocusEvent) {
  holdControls('focus', modality.readModality() === 'keyboard' && isElement(event.target) && event.target.matches(':focus-visible'));
}
function onBlur(event: FocusEvent) {
  if (!isNode(event.relatedTarget) || !root.value?.contains(event.relatedTarget)) holdControls('focus', false);
}
function onMove(event: PointerEvent) {
  if (event.pointerType === 'mouse') wakeControls();
}
function onLeave(event: PointerEvent) {
  if (event.pointerType === 'mouse' && !holds.size) {
    idle.value = true;
    clearTimeout(timer);
  }
}

function nativeListener<E extends Event>(listener: unknown): (event: E) => void {
  return event => {
    for (const handler of Array.isArray(listener) ? listener : [listener]) {
      if (typeof handler === 'function') handler(event);
      if (event.defaultPrevented) return;
    }
  };
}

function rootBindings() {
  const {onKeydown, onPointerdown, onPointermove, onPointerleave, ...rest} = attrs;
  return mergeProps(rest, themeProps('media-player', {controls: controlsVisible.value ? 'visible' : 'hidden'}), focusStyle, {
    class: props.className,
    style: toStyle(props.xstyle, props.style),
    onKeydown: composeEventHandlers(
      nativeListener<KeyboardEvent>(onKeydown),
      props.onKeyDown,
      onKeydownInternal,
    ),
    onPointerdown: composeEventHandlers(nativeListener<PointerEvent>(onPointerdown), props.onPointerDown, onDown),
    onPointermove: composeEventHandlers(nativeListener<PointerEvent>(onPointermove), props.onPointerMove, onMove),
    onPointerleave: composeEventHandlers(nativeListener<PointerEvent>(onPointerleave), props.onPointerLeave, onLeave),
    onFocusin: composeEventHandlers(props.onFocus, onFocus),
    onFocusout: composeEventHandlers(props.onBlur, onBlur),
  });
}
defineExpose({el: root});
</script>

<template>
  <div ref="root" v-bind="rootBindings()" role="group" :aria-label="label" tabindex="0">
    <slot />
  </div>
</template>

<style>
@layer astryx-base {
  .astryx-media-player { position: relative; min-width: 0; container-type: inline-size; }
  .astryx-media-player[data-controls='hidden']:not([aria-disabled='true']) { cursor: none; }
  .astryx-media-player:fullscreen { width: 100%; height: 100%; }
  .astryx-media-time {
    flex-shrink: 0;
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-variant-numeric: tabular-nums;
    color: var(--color-text-primary);
    white-space: nowrap;
  }
}
</style>
