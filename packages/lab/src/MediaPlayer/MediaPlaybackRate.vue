<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, onBeforeUnmount, ref, useId, useTemplateRef, watch} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {DropdownMenu, DropdownMenuRadioGroup, DropdownMenuRadioItem} from '@syntrofic/core/DropdownMenu';
import {Slider} from '@syntrofic/core/Slider';
import {useLocale, useTranslator} from '@syntrofic/core/i18n';
import {cx, themeProps} from '@syntrofic/core/utils';
import MediaControlGroup from './MediaControlGroup.vue';
import {DEFAULT_PLAYBACK_RATES, useMediaPlayerContext} from './MediaPlayerContext';
import type {MediaPlaybackRateProps} from './types';

const props = withDefaults(defineProps<MediaPlaybackRateProps>(), {variant: 'slider', size: 'md', sliderPlacement: 'end'});
const group = useTemplateRef<InstanceType<typeof MediaControlGroup>>('group');
defineExpose({el: computed(() => group.value?.el ?? null)});
const {state, store, holdLayer} = useMediaPlayerContext('MediaPlaybackRate');
const id = useId();
const t = useTranslator();
const locale = useLocale();
const last = ref<number>();
const active = computed(() => state.value.playbackRate);
const rates = computed(() => props.rates?.length ? props.rates : DEFAULT_PLAYBACK_RATES);
const rateLabel = (rate: number) => new Intl.NumberFormat(locale.value, {maximumFractionDigits: 2}).format(rate);
const label = (rate: number) => t('@astryx.mediaPlayer.playbackRate', {rate: rateLabel(rate)});
const ariaLabel = computed(() => t('@astryx.mediaPlayer.playbackSpeedValue', {rate: rateLabel(active.value)}));
const buttonClass = cx(themeProps('media-playback-rate-button').class, 'astryx-media-playback-rate__button');
const menuButton = computed(() => ({
  label: label(active.value),
  'aria-label': ariaLabel.value,
  size: props.size,
  variant: 'ghost' as const,
  tooltip: t('@astryx.mediaPlayer.playbackSpeed'),
  className: buttonClass,
}));
const rateIndex = computed(() => rates.value.reduce((closest, rate, index, all) =>
  Math.abs(rate - active.value) < Math.abs((all[closest] ?? 1) - active.value) ? index : closest, 0));
watch(active, rate => { if (rate !== 1) last.value = rate; });
function toggle() { store.actions.setPlaybackRate(active.value === 1 ? last.value ?? rates.value.find(rate => rate > 1) ?? 1 : 1); }
function select(rate: string) { store.actions.setPlaybackRate(Number(rate)); }
function change(value: number | [number, number]) {
  if (typeof value === 'number') store.actions.setPlaybackRate(rates.value[value] ?? 1);
}
onBeforeUnmount(() => holdLayer(id, false));
</script>

<template>
  <MediaControlGroup ref="group" v-bind="themeProps('media-playback-rate', {variant})" :has-slider="variant === 'slider'"
    :placement="sliderPlacement" :class="className" :style="[xstyle, style]">
    <DropdownMenu v-if="variant === 'menu'" :button="menuButton"
      @open-change="next => holdLayer(id, next)">
      <DropdownMenuRadioGroup :label="t('@astryx.mediaPlayer.playbackSpeed')" :value="String(active)" :on-change="select">
        <DropdownMenuRadioItem v-for="rate in rates" :key="rate" :value="String(rate)" :label="label(rate)" />
      </DropdownMenuRadioGroup>
    </DropdownMenu>
    <Button v-else :label="label(active)" :aria-label="ariaLabel" :size="size" variant="ghost"
      :class="buttonClass" :on-click="toggle" />
    <template #slider="{gap}">
      <Slider :label="t('@astryx.mediaPlayer.playbackSpeed')" is-label-hidden :value="rateIndex" :min="0" :max="Math.max(rates.length - 1, 1)"
        :step="1" value-display="tooltip" :format-value="index => label(rates[index] ?? 1)" :on-change="change" :width="88"
        :container-xstyle="gap" :container-class-name="themeProps('media-playback-rate-slider').class" />
    </template>
  </MediaControlGroup>
</template>

<style>
@layer astryx-base {
  .astryx-media-playback-rate__button { min-width: calc(4.5ch + var(--spacing-3) * 2); font-variant-numeric: tabular-nums; }
}
</style>
