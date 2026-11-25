<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, mergeProps, onBeforeUnmount, shallowRef, useAttrs, type CSSProperties} from 'vue';
import {themeProps, type XStyle} from '@syntrofic/core/utils';
import {useMediaPlayerContext} from './MediaPlayerContext';

/**
 * Vue passes native media attributes through attrs. Only the component's own
 * discriminator and style contract are props here; the exported
 * MediaPlayerElementProps types retain the official camel-cased media API.
 */
interface MediaPlayerElementInputProps {
  kind: 'audio' | 'video';
  xstyle?: XStyle;
  className?: string;
  style?: CSSProperties;
}

defineOptions({inheritAttrs: false});
const props = defineProps<MediaPlayerElementInputProps>();
const attrs = useAttrs();
const {element} = useMediaPlayerContext('MediaPlayerElement');
const el = shallowRef<HTMLMediaElement | null>(null);
const playsInline = computed(() => {
  const value = attrs.playsInline ?? attrs.playsinline;
  return value == null || value === '' ? true : value !== false;
});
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
  <video v-if="kind === 'video'" :ref="attach" v-bind="nativeAttrs()"
    :controls="false" :playsinline="playsInline">
    <slot />
  </video>
  <audio v-else :ref="attach" v-bind="nativeAttrs()" :controls="false">
    <slot />
  </audio>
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
