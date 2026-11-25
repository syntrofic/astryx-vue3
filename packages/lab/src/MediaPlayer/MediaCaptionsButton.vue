<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, useAttrs, useTemplateRef} from 'vue';
import {ToggleButton} from '@syntrofic/core/ToggleButton';
import {useTranslator} from '@syntrofic/core/i18n';
import {themeProps} from '@syntrofic/core/utils';
import {useMediaPlayerContext} from './MediaPlayerContext';
import {mediaIcon} from './mediaIcons';
import type {MediaButtonPartProps} from './types';

defineOptions({name: 'MediaCaptionsButton', inheritAttrs: false});
const props = defineProps<MediaButtonPartProps>();
const attrs = useAttrs();
const buttonRef = useTemplateRef<{el?: HTMLButtonElement | null; focus?: () => void; blur?: () => void}>('buttonRef');
defineExpose({
  el: computed(() => buttonRef.value?.el ?? null),
  focus: () => buttonRef.value?.focus?.(),
  blur: () => buttonRef.value?.blur?.(),
});
const {state, store} = useMediaPlayerContext('MediaCaptionsButton');
const t = useTranslator();
const themed = themeProps('media-captions-button');
const label = computed(() => t('@astryx.mediaPlayer.captions'));
const isPressed = computed(() => state.value.activeTextTrackId != null);
function toggle() {
  store.actions.toggleCaptions();
}
</script>

<template>
  <ToggleButton
    v-if="state.textTracks.length > 0"
    ref="buttonRef"
    v-bind="attrs"
    :class="[themed.class, props.className, attrs.class]"
    :style="[props.style, attrs.style]"
    :xstyle="props.xstyle"
    :label="label"
    :tooltip="label"
    :icon="mediaIcon('captions')"
    is-icon-only
    :is-pressed="isPressed"
    :size="props.size"
    :on-click="props.onClick"
    @pressed-change="toggle" />
</template>
