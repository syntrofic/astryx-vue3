// Copyright (c) Meta Platforms, Inc. and affiliates.
<!-- 移植自 @astryxdesign/core@0.7.17 src/theme/MediaTheme.tsx -->

<script setup lang="ts">
import {computed, shallowRef} from 'vue';
import {MediaDarkPage, useMediaDarkPageSide} from './MediaDarkPage';
import {mediaDarkPageAttribute} from './mediaDarkPageAttribute';
import {useAutoMediaMode} from './useAutoMediaMode';
import type {MediaThemeMode, MediaThemeProps} from './MediaTheme.types';

defineOptions({name: 'AstryxMediaTheme', inheritAttrs: false});

const props = withDefaults(defineProps<MediaThemeProps>(), {fallback: 'dark'});

const root = shallowRef<HTMLDivElement | null>(null);
const detected = useAutoMediaMode(root, () => props.mode === 'auto');
const darkPageSide = useMediaDarkPageSide();
const resolved = computed<Exclude<MediaThemeMode, 'auto'>>(() =>
  props.mode === 'auto' ? detected.value ?? props.fallback : props.mode,
);
const darkPageAttrs = computed(() => {
  const side = darkPageSide?.value;
  return resolved.value !== 'off' && side ? mediaDarkPageAttribute(side) : {};
});
</script>

<template>
  <div
    ref="root"
    class="astryx-media-theme__root"
    :class="resolved === 'off' ? undefined : 'astryx-media-theme__active'"
    :data-astryx-media="resolved === 'off' ? undefined : resolved"
    v-bind="darkPageAttrs"
  >
    <MediaDarkPage :side="null"><slot /></MediaDarkPage>
  </div>
</template>

<style>
@layer astryx-base {
  .astryx-media-theme__root {
    display: contents;
  }

  .astryx-media-theme__active {
    color: var(--color-text-primary);
  }
}
</style>
