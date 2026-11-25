<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {mergeProps, onBeforeUnmount, shallowRef, useAttrs} from 'vue';
import {themeProps} from '@syntrofic/core/utils';
import {useMediaPlayerContext} from './MediaPlayerContext';
import type {MediaPlayerAudioElementProps, MediaPlayerVideoElementProps} from './types';

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<Omit<MediaPlayerAudioElementProps, 'kind'> &
  Partial<Omit<MediaPlayerVideoElementProps, 'kind'>> & {kind: 'audio' | 'video'}>(), {playsInline: true});
const attrs = useAttrs();
const {element} = useMediaPlayerContext('MediaPlayerElement');
const el = shallowRef<HTMLMediaElement | null>(null);
function attach(value: unknown) {
  const previous = el.value;
  el.value = value as HTMLMediaElement | null;
  if (el.value || element.value === previous) element.value = el.value;
}
onBeforeUnmount(() => attach(null));
function nativeAttrs() {
  return mergeProps(attrs, themeProps('media-player-element', {kind: props.kind}), {
    class: props.className,
    style: [props.xstyle, props.style],
  });
}
defineExpose({el});
</script>

<template>
  <component :is="kind" :ref="attach" v-bind="nativeAttrs()"
    :src="src" :preload="preload" :crossorigin="crossOrigin" :autoplay="autoPlay" :muted="muted" :loop="loop"
    :controls="false" :poster="kind === 'video' ? props.poster : undefined"
    :playsinline="kind === 'video' && playsInline"
    :width="kind === 'video' ? width : undefined" :height="kind === 'video' ? height : undefined"
    :disablepictureinpicture="kind === 'video' && disablePictureInPicture ? '' : undefined"
    :disableremoteplayback="kind === 'video' && disableRemotePlayback ? '' : undefined">
    <slot />
  </component>
</template>

<style>
@layer astryx-base {
  video.astryx-media-player-element {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
    background-color: var(--color-background-inverted);
  }
}
</style>
