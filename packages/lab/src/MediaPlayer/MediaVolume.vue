<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, useTemplateRef} from 'vue';
import {Slider} from '@syntrofic/core/Slider';
import {useLocale, useTranslator} from '@syntrofic/core/i18n';
import {themeProps} from '@syntrofic/core/utils';
import {MediaMuteButton} from './MediaButtons';
import MediaControlGroup from './MediaControlGroup.vue';
import {useMediaPlayerContext} from './MediaPlayerContext';
import type {MediaVolumeProps} from './types';

withDefaults(defineProps<MediaVolumeProps>(), {hasSlider: true, sliderPlacement: 'start'});
const group = useTemplateRef<InstanceType<typeof MediaControlGroup>>('group');
defineExpose({el: computed(() => group.value?.el ?? null)});
const {state, store} = useMediaPlayerContext('MediaVolume');
const t = useTranslator();
const locale = useLocale();
const label = computed(() => t('@astryx.mediaPlayer.volume'));
const format = (value: number) => new Intl.NumberFormat(locale.value, {style: 'percent'}).format(value / 100);
const sliderChange = (value: number | [number, number]) => {
  if (typeof value === 'number') store.actions.setVolume(value / 100);
};
</script>

<template>
  <MediaControlGroup ref="group" v-bind="themeProps('media-volume')" :has-slider="hasSlider && state.canSetVolume"
    :placement="sliderPlacement" :class="className" :style="[xstyle, style]">
    <MediaMuteButton :size="size" />
    <template #slider="{gap}">
      <Slider :label="label" is-label-hidden :value="state.isMuted ? 0 : Math.round(state.volume * 100)" :min="0" :max="100" :step="1"
        value-display="tooltip" :format-value="format" :on-change="sliderChange" :width="72" :container-xstyle="gap"
        :container-class-name="themeProps('media-volume-slider').class" />
    </template>
  </MediaControlGroup>
</template>
