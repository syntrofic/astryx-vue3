<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, watch} from 'vue';
import {AspectRatio} from '@syntrofic/core/AspectRatio';
import {IconButton} from '@syntrofic/core/IconButton';
import {useCommittedRef} from '@syntrofic/core/composables';
import {useTranslator} from '@syntrofic/core/i18n';
import {themeProps} from '@syntrofic/core/utils';
import MediaPlayButton from './MediaPlayButton.vue';
import MediaSeekButton from './MediaSeekButton.vue';
import MediaTime from './MediaTime.vue';
import {mediaIcon} from './mediaIcons';
import {useMediaPlayerContext} from './MediaPlayerContext';
import MediaPlaybackRate from './MediaPlaybackRate.vue';
import MediaTimeSlider from './MediaTimeSlider.vue';
import MediaVolume from './MediaVolume.vue';
import type {AudioPlayerProps} from './types';

const props = defineProps<Pick<AudioPlayerProps, 'title' | 'subtitle' | 'artworkSrc' | 'artwork' |
  'chapters' | 'markers' | 'onPreviousTrack' | 'onNextTrack'> & {
  artworkAspectRatio: number;
  skipBackSeconds: number;
  skipForwardSeconds: number;
}>();
const {root, store} = useMediaPlayerContext('AudioPlayer');
const previousTrack = useCommittedRef(() => props.onPreviousTrack);
const nextTrack = useCommittedRef(() => props.onNextTrack);
const t = useTranslator();
const artworkTheme = themeProps('media-artwork');
const trackButtonTheme = themeProps('media-track-button');
const Artwork = () => props.artwork ?? (props.artworkSrc
  ? h('img', {src: props.artworkSrc, alt: ''})
  : h('span', {class: 'astryx-audio-player__artwork-placeholder'}, [mediaIcon('audioFile')]));

watch([root, () => props.title, () => props.subtitle, () => props.artworkSrc,
  () => props.skipBackSeconds, () => props.skipForwardSeconds,
  () => !!props.onPreviousTrack, () => !!props.onNextTrack], ([element], _, cleanup) => {
  const view = element?.ownerDocument.defaultView as (Window & typeof globalThis) | null | undefined;
  const session = view?.navigator.mediaSession;
  const Metadata = view?.MediaMetadata;
  if (!session || !Metadata) return;
  const mediaSession = session;
  const MediaMetadataCtor = Metadata;
  let metadata: MediaMetadata | undefined;
  const handlers: Partial<Record<MediaSessionAction, MediaSessionActionHandler>> = {
    play: () => void store.actions.play(),
    pause: store.actions.pause,
    seekbackward: details => store.actions.seekBy(-(details.seekOffset ?? props.skipBackSeconds)),
    seekforward: details => store.actions.seekBy(details.seekOffset ?? props.skipForwardSeconds),
    seekto: details => { if (details.seekTime != null) store.actions.seek(details.seekTime); },
    ...(props.onPreviousTrack ? {previoustrack: () => previousTrack.value?.()} : {}),
    ...(props.onNextTrack ? {nexttrack: () => nextTrack.value?.()} : {}),
  };
  function setHandler(action: MediaSessionAction, handler: MediaSessionActionHandler | null) {
    try { session?.setActionHandler(action, handler); } catch { /* Platform-specific action. */ }
  }
  const actions = new Set([...Object.keys(handlers), 'previoustrack', 'nexttrack'] as MediaSessionAction[]);
  const ownsSession = () => metadata != null && mediaSession.metadata === metadata;
  function syncSession() {
    const {isPaused} = store.getState();
    if (!isPaused && !ownsSession()) {
      metadata = new MediaMetadataCtor({title: props.title, artist: props.subtitle ?? '',
        artwork: props.artworkSrc != null ? [{src: props.artworkSrc}] : []});
      mediaSession.metadata = metadata;
      for (const action of actions) setHandler(action, handlers[action] ?? null);
    }
    if (ownsSession()) mediaSession.playbackState = isPaused ? 'paused' : 'playing';
  }
  const stop = store.subscribe(syncSession);
  cleanup(() => {
    stop();
    if (ownsSession()) {
      mediaSession.metadata = null;
      for (const action of actions) setHandler(action, null);
    }
  });
  // A mounted Vue media ref can already have reported its autoplay state.
  syncSession();
}, {flush: 'post'});
</script>

<template>
  <div class="astryx-audio-player__header">
    <AspectRatio v-bind="artworkTheme" class="astryx-audio-player__artwork" fit="cover"
      :ratio="artworkAspectRatio" :style="{width: `${48 * artworkAspectRatio}px`}">
      <Artwork />
    </AspectRatio>
    <div class="astryx-audio-player__titles">
      <strong>{{ title }}</strong>
      <span v-if="subtitle">{{ subtitle }}</span>
    </div>
  </div>
  <MediaTimeSlider :chapters="chapters" :markers="markers" />
  <div dir="ltr" class="astryx-audio-player__times">
    <MediaTime display="current" /><MediaTime display="remaining" />
  </div>
  <div dir="ltr" class="astryx-audio-player__controls">
    <MediaPlaybackRate class="astryx-audio-player__speed" />
    <div class="astryx-audio-player__transport">
      <IconButton v-if="onPreviousTrack" :label="t('@astryx.mediaPlayer.previousTrack')" :icon="mediaIcon('previousTrack')"
        v-bind="trackButtonTheme" size="md" variant="ghost" :on-click="onPreviousTrack" />
      <MediaSeekButton :offset="-skipBackSeconds" />
      <MediaPlayButton size="lg" variant="primary" />
      <MediaSeekButton :offset="skipForwardSeconds" />
      <IconButton v-if="onNextTrack" :label="t('@astryx.mediaPlayer.nextTrack')" :icon="mediaIcon('nextTrack')"
        v-bind="trackButtonTheme" size="md" variant="ghost" :on-click="onNextTrack" />
    </div>
    <MediaVolume class="astryx-audio-player__volume" />
  </div>
</template>

<style>
@layer astryx-base {
  .astryx-audio-player { display:flex; flex-direction:column; gap:var(--spacing-2); color:var(--color-text-primary); }
  .astryx-audio-player__header { display:flex; align-items:center; gap:var(--spacing-3); min-width:0; }
  .astryx-audio-player__artwork { flex-shrink:0; overflow:hidden;
    border-radius:var(--radius-element); background:var(--color-background-muted); }
  .astryx-audio-player__artwork-placeholder { display:flex; align-items:center; justify-content:center;
    color:var(--color-text-secondary); font-size:24px; }
  .astryx-audio-player__titles { display:flex; flex-direction:column; min-width:0; }
  .astryx-audio-player__titles > * { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .astryx-audio-player__titles span,.astryx-audio-player__times { font-size:var(--text-supporting-size); color:var(--color-text-secondary); }
  .astryx-audio-player__times { display:flex; justify-content:space-between; }
  .astryx-audio-player__controls { display:grid; grid-template-columns:1fr auto 1fr; align-items:center; gap:var(--spacing-2); }
  .astryx-audio-player__transport { display:flex; align-items:center; gap:var(--spacing-2); }
  .astryx-audio-player__speed { justify-self:start; }
  .astryx-audio-player__volume { justify-self:end; }
}
</style>
