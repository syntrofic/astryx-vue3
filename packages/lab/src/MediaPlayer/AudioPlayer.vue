<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, useAttrs, useTemplateRef} from 'vue';
import {Section} from '@syntrofic/core/Section';
import AudioPlayerControls from './AudioPlayerControls.vue';
import MediaPlayer from './MediaPlayer.vue';
import MediaPlayerElement from './MediaPlayerElement.vue';
import type {AudioPlayerProps} from './types';

defineOptions({inheritAttrs: false});
withDefaults(defineProps<AudioPlayerProps>(), {artworkAspectRatio: 1, skipBackSeconds: 15, skipForwardSeconds: 30, preload: 'metadata'});
const root = useTemplateRef<InstanceType<typeof MediaPlayer>>('root');
const attrs = useAttrs();
function playerAttrs() {
  const {class: _class, style: _style, ...rest} = attrs;
  return rest;
}
defineExpose({el: computed(() => root.value?.el ?? null)});
</script>

<template>
  <Section :xstyle="xstyle" :class="[className, $attrs.class]" :style="style">
    <MediaPlayer ref="root" v-bind="playerAttrs()" class="astryx-audio-player" :label="label ?? title"
      :on-play="onPlay" :on-pause="onPause" :on-ended="onEnded" :on-error="onError"
      :on-key-down="onKeyDown" :on-pointer-move="onPointerMove" :on-pointer-down="onPointerDown"
      :on-pointer-leave="onPointerLeave" :on-focus="onFocus" :on-blur="onBlur">
      <MediaPlayerElement kind="audio" :src="src" :preload="preload" :cross-origin="crossOrigin" />
      <AudioPlayerControls :title="title" :subtitle="subtitle" :artwork-src="artworkSrc" :artwork="artwork"
        :artwork-aspect-ratio="artworkAspectRatio" :skip-back-seconds="skipBackSeconds" :skip-forward-seconds="skipForwardSeconds"
        :on-previous-track="onPreviousTrack" :on-next-track="onNextTrack" :chapters="chapters" :markers="markers" />
    </MediaPlayer>
  </Section>
</template>
