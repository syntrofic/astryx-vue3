<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, useTemplateRef} from 'vue';
import {toStyle} from '@syntrofic/core/utils';
import MediaPlayer from './MediaPlayer.vue';
import MediaPlayerElement from './MediaPlayerElement.vue';
import VideoPlayerSurface from './VideoPlayerSurface.vue';
import type {VideoPlayerProps} from './types';

const props = withDefaults(defineProps<VideoPlayerProps>(), {aspectRatio: 16 / 9, preload: 'metadata'});
const surfaceStyle = computed(() => toStyle({aspectRatio: props.aspectRatio}, props.xstyle));
const root = useTemplateRef<InstanceType<typeof MediaPlayer>>('root');
defineExpose({el: computed(() => root.value?.el ?? null)});
</script>

<template>
  <MediaPlayer ref="root" class="astryx-video-player" :label="label" :on-play="onPlay" :on-pause="onPause"
    :on-ended="onEnded" :on-error="onError" :class-name="className" :xstyle="surfaceStyle" :style="style"
    :on-key-down="onKeyDown" :on-pointer-move="onPointerMove" :on-pointer-down="onPointerDown"
    :on-pointer-leave="onPointerLeave" :on-focus="onFocus" :on-blur="onBlur">
    <MediaPlayerElement kind="video" :src="src" :poster="poster" :preload="preload" :cross-origin="crossOrigin"
      :auto-play="hasAutoPlay" :muted="hasAutoPlay" :loop="isLooping">
      <track v-for="track in captions" :key="track.src" :kind="track.kind ?? 'captions'" :src="track.src"
        :label="track.label" :srclang="track.language" :default="track.isDefault">
    </MediaPlayerElement>
    <VideoPlayerSurface :chapters="chapters" :markers="markers" />
  </MediaPlayer>
</template>

<style>
@layer astryx-base {
  .astryx-video-player { inline-size:100%; overflow:clip; border-radius:var(--radius-element); background:var(--color-background-inverted); }
}
</style>
