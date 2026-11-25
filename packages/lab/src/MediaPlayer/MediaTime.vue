<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, useAttrs, useTemplateRef} from 'vue';
import {useTranslator} from '@syntrofic/core/i18n';
import {themeProps} from '@syntrofic/core/utils';
import {formatClock, useMediaPlayerContext} from './MediaPlayerContext';
import type {MediaTimeProps} from './types';

defineOptions({name: 'MediaTime', inheritAttrs: false});
const props = withDefaults(defineProps<MediaTimeProps>(), {display: 'current-duration'});
const attrs = useAttrs();
const el = useTemplateRef<HTMLSpanElement>('el');
defineExpose({el});
const {state, scrubTime} = useMediaPlayerContext('MediaTime');
const t = useTranslator();
const text = computed(() => {
  const duration = state.value.duration;
  const time = scrubTime.value ?? state.value.currentTime;
  const hasHours = Number.isFinite(duration) && duration >= 3600;
  if (duration === Infinity) return t('@astryx.mediaPlayer.live');
  if (props.display === 'current') return formatClock(time, hasHours);
  if (props.display === 'duration') return formatClock(duration, hasHours);
  if (props.display === 'remaining') {
    return t('@astryx.mediaPlayer.timeRemaining', {
      remaining: formatClock(Math.max(duration - time, 0), hasHours),
    });
  }
  return t('@astryx.mediaPlayer.timeReadout', {
    current: formatClock(time, hasHours),
    duration: formatClock(duration, hasHours),
  });
});
const themed = computed(() => themeProps('media-time', {display: props.display}));
</script>

<template>
  <span
    ref="el"
    v-bind="attrs"
    dir="ltr"
    :data-display="themed['data-display']"
    :class="[themed.class, props.className, attrs.class]"
    :style="[props.xstyle, props.style, attrs.style]">{{ text }}</span>
</template>

<style>
@layer astryx-base {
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
