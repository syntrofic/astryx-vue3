<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, useAttrs, useTemplateRef} from 'vue';
import {IconButton} from '@syntrofic/core/IconButton';
import {useTranslator} from '@syntrofic/core/i18n';
import {themeProps} from '@syntrofic/core/utils';
import {useMediaPlayerContext} from './MediaPlayerContext';
import {mediaIcon} from './mediaIcons';
import type {MediaButtonPartProps} from './types';

defineOptions({name: 'MediaFullscreenButton', inheritAttrs: false});
const props = defineProps<MediaButtonPartProps>();
const attrs = useAttrs();
const buttonRef = useTemplateRef<{el?: HTMLButtonElement | null; focus?: () => void; blur?: () => void}>('buttonRef');
defineExpose({
  el: computed(() => buttonRef.value?.el ?? null),
  focus: () => buttonRef.value?.focus?.(),
  blur: () => buttonRef.value?.blur?.(),
});
const {state, store} = useMediaPlayerContext('MediaFullscreenButton');
const t = useTranslator();
const themed = themeProps('media-fullscreen-button');
const label = computed(() => t(state.value.isFullscreen ? '@astryx.mediaPlayer.exitFullscreen' : '@astryx.mediaPlayer.enterFullscreen'));
const iconName = computed(() => state.value.isFullscreen ? 'fullscreenExit' : 'fullscreenEnter');
function handleClick(event: MouseEvent) {
  props.onClick?.(event);
  if (!event.defaultPrevented) store.actions.toggleFullscreen();
}
</script>

<template>
  <IconButton
    v-if="state.canFullscreen"
    ref="buttonRef"
    v-bind="attrs"
    :class="[themed.class, props.className, attrs.class]"
    :style="[props.style, attrs.style]"
    :xstyle="props.xstyle"
    :label="label"
    :tooltip="label"
    :icon="mediaIcon(iconName)"
    variant="ghost"
    :size="props.size"
    :on-click="handleClick" />
</template>
