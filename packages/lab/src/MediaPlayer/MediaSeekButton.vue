<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, useAttrs, useTemplateRef} from 'vue';
import {IconButton} from '@syntrofic/core/IconButton';
import {useTranslator} from '@syntrofic/core/i18n';
import {themeProps} from '@syntrofic/core/utils';
import {useMediaPlayerContext} from './MediaPlayerContext';
import {mediaIcon} from './mediaIcons';
import type {MediaSeekButtonProps} from './types';

defineOptions({name: 'MediaSeekButton', inheritAttrs: false});
const props = defineProps<MediaSeekButtonProps>();
const attrs = useAttrs();
const buttonRef = useTemplateRef<{el?: HTMLButtonElement | null; focus?: () => void; blur?: () => void}>('buttonRef');
defineExpose({
  el: computed(() => buttonRef.value?.el ?? null),
  focus: () => buttonRef.value?.focus?.(),
  blur: () => buttonRef.value?.blur?.(),
});
const {state, store} = useMediaPlayerContext('MediaSeekButton');
const t = useTranslator();
const themed = themeProps('media-seek-button');
const seconds = computed(() => Math.abs(Math.round(props.offset)));
const label = computed(() => t(props.offset < 0 ? '@astryx.mediaPlayer.skipBack' : '@astryx.mediaPlayer.skipForward', {seconds: seconds.value}));
const iconName = computed(() => props.offset < 0 ? 'skipBack' : 'skipForward');
const isDisabled = computed(() => !(Number.isFinite(state.value.duration) && state.value.duration > 0));
function handleClick(event: MouseEvent) {
  props.onClick?.(event);
  if (!event.defaultPrevented) store.actions.seekBy(props.offset);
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
    variant="ghost"
    :size="props.size"
    :is-disabled="isDisabled"
    :on-click="handleClick" />
</template>
