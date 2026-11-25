<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, useTemplateRef, watch} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Spinner} from '@syntrofic/core/Spinner';
import {Text} from '@syntrofic/core/Text';
import {useTranslator} from '@syntrofic/core/i18n';
import {MediaTheme} from '@syntrofic/core/theme';
import MediaCaptionsButton from './MediaCaptionsButton.vue';
import MediaFullscreenButton from './MediaFullscreenButton.vue';
import MediaPlayButton from './MediaPlayButton.vue';
import MediaTime from './MediaTime.vue';
import {useMediaPlayerContext} from './MediaPlayerContext';
import MediaTimeSlider from './MediaTimeSlider.vue';
import MediaVolume from './MediaVolume.vue';
import {layOutCues} from './cues';
import type {MediaTimeSliderProps} from './types';

defineProps<Pick<MediaTimeSliderProps, 'chapters' | 'markers'>>();
const {element, store, state, toggleControls, focusPlayer, layerOpen, controlsVisible} = useMediaPlayerContext('VideoPlayer');
const t = useTranslator();
const bar = useTemplateRef<HTMLDivElement>('bar');
const before = computed(() => !state.value.hasStarted && !state.value.error && !layerOpen.value);
let pointerType = 'mouse';
watch([element, bar], ([video, controls], _, cleanup) => {
  if (video?.localName === 'video' && controls) cleanup(layOutCues(video as HTMLVideoElement, controls));
}, {flush: 'post'});
function activateSurface() {
  if (pointerType === 'touch') toggleControls();
  else store.actions.togglePaused();
}
function retry() { focusPlayer(); store.actions.reload(); }
</script>

<template>
  <div class="astryx-video-player__surface" aria-hidden="true"
    @pointerdown="pointerType = $event.pointerType" @click="activateSurface"
    @dblclick="() => { if (pointerType !== 'touch') store.actions.toggleFullscreen(); }" />
  <MediaTheme mode="dark">
    <div v-if="state.error" class="astryx-video-player__center">
      <div class="astryx-video-player__error">
        <Text>{{ t('@astryx.mediaPlayer.error') }}</Text>
        <Button :label="t('@astryx.mediaPlayer.retry')" variant="secondary" :on-click="retry" />
      </div>
    </div>
    <div v-else-if="state.isWaiting && state.hasStarted" class="astryx-video-player__center">
      <Spinner size="lg" shade="onMedia" aria-hidden="true" />
    </div>
    <div v-else-if="!state.hasStarted || state.isEnded" class="astryx-video-player__center">
      <div class="astryx-video-player__big-play astryx-video-player__frosted">
        <MediaPlayButton size="lg" tabindex="-1" aria-hidden="true" :on-click="focusPlayer" />
      </div>
    </div>
    <div ref="bar" dir="ltr" class="astryx-video-player__bar astryx-video-player__frosted"
      :data-before-playback="before || undefined" :data-visible="controlsVisible ? 'true' : 'false'">
      <MediaPlayButton class="astryx-video-player__compact-control" />
      <MediaTimeSlider :chapters="chapters" :markers="markers" />
      <MediaTime class="astryx-video-player__time" />
      <MediaVolume class="astryx-video-player__volume" />
      <MediaCaptionsButton class="astryx-video-player__compact-control" />
      <MediaFullscreenButton class="astryx-video-player__compact-control" />
    </div>
  </MediaTheme>
</template>

<style>
@layer astryx-base {
  .astryx-video-player__surface,.astryx-video-player__center { position:absolute; inset:0; }
  .astryx-video-player__center { display:flex; align-items:center; justify-content:center; pointer-events:none; }
  .astryx-video-player__error,.astryx-video-player__big-play { pointer-events:auto; }
  .astryx-video-player__error { display:grid; gap:var(--spacing-3); justify-items:center; }
  .astryx-video-player__big-play { border-radius:var(--radius-full); padding:var(--spacing-2); }
  .astryx-video-player__frosted { background:color-mix(in srgb, var(--color-background-surface) 80%, transparent); backdrop-filter:blur(12px); }
  .astryx-video-player__bar { --media-bar-inset:var(--spacing-2); --media-timeline-track:color-mix(in srgb, var(--color-accent) 24%, transparent);
    position:absolute; inset-inline:var(--media-bar-inset);
    inset-block-end:var(--media-bar-inset); padding:var(--spacing-1); border-radius:var(--radius-container);
    display:flex; align-items:center; gap:var(--spacing-2); color:var(--color-text-primary);
    transition:opacity var(--duration-medium) var(--ease-standard), translate var(--duration-medium) var(--ease-standard); }
  .astryx-video-player__bar[data-visible='false'],.astryx-video-player__bar[data-before-playback]:not(:focus-within) {
    --_media-controls-pointer-events:none;
    opacity:0; translate:0 var(--media-bar-inset); pointer-events:none;
  }
  .astryx-video-player__time { flex-shrink:0; }
  @container (max-width: 480px) { .astryx-video-player__volume { display:none; } }
  @container (max-width: 360px) {
    .astryx-video-player__time { display:none; }
    .astryx-video-player__bar { --media-bar-inset:var(--spacing-1); gap:var(--spacing-1); padding:calc(var(--spacing-1) / 2); }
    .astryx-video-player__compact-control { --size-element-md:var(--size-element-sm); }
  }
  @media (prefers-reduced-motion:reduce) { .astryx-video-player__bar { transition-duration:0s; } }
  @media (prefers-contrast:more) {
    .astryx-video-player__frosted { background:color-mix(in srgb, var(--color-background-surface) 95%, transparent); }
  }
  @media (prefers-reduced-transparency:reduce) {
    .astryx-video-player__frosted { background:var(--color-background-surface); backdrop-filter:none; }
  }
}
</style>
