<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, useAttrs, useTemplateRef} from 'vue';
import {IconButton} from '@syntrofic/core/IconButton';
import {useTranslator} from '@syntrofic/core/i18n';
import {themeProps} from '@syntrofic/core/utils';
import {useMediaPlayerContext} from './MediaPlayerContext';
import {mediaIcon} from './mediaIcons';
import type {MediaPlayButtonProps} from './types';

defineOptions({name: 'MediaPlayButton', inheritAttrs: false});
const props = withDefaults(defineProps<MediaPlayButtonProps>(), {variant: 'ghost'});
const attrs = useAttrs();
const buttonRef = useTemplateRef<{el?: HTMLButtonElement | null; focus?: () => void; blur?: () => void}>('buttonRef');
defineExpose({
  el: computed(() => buttonRef.value?.el ?? null),
  focus: () => buttonRef.value?.focus?.(),
  blur: () => buttonRef.value?.blur?.(),
});
const {state, store} = useMediaPlayerContext('MediaPlayButton');
const t = useTranslator();
const themed = themeProps('media-play-button');
const iconName = computed(() => state.value.isEnded ? 'replay' : state.value.isPaused ? 'play' : 'pause');
const label = computed(() => t(`@astryx.mediaPlayer.${iconName.value}`));
function handleClick(event: MouseEvent) {
  props.onClick?.(event);
  if (!event.defaultPrevented) store.actions.togglePaused();
}
</script>

<template>
  <IconButton
    ref="buttonRef"
    v-bind="attrs"
    :class="[themed.class, props.className, attrs.class]"
    :style="[props.style, attrs.style]"
    :xstyle="props.xstyle"
    :label="label"
    :tooltip="label"
    :icon="mediaIcon(iconName)"
    :variant="props.variant"
    :size="props.size"
    :on-click="handleClick" />
</template>
