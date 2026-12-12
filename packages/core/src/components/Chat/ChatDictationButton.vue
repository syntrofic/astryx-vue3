<template>
  <span
    ref="el"
    v-if="shouldRender"
    v-bind="rootProps"
    :class="['astryx-chat-dictation-button', props.className]"
    :style="[toStyle(props.xstyle), props.style]">
    <span
      v-if="dictation.isListening"
      aria-hidden="true"
      class="astryx-chat-dictation-button__bars"
      :style="{gap: `${barGap}px`, height: `${barMaxHeight}px`}">
      <span
        v-for="(level, index) in boostedBands.slice(0, BAR_COUNT)"
        :key="index"
        class="astryx-chat-dictation-button__bar"
        :style="barStyle(level)">
      </span>
    </span>
    <Button
      :label="accessibleLabel"
      :aria-label="accessibleLabel"
      variant="ghost"
      :size="size"
      :is-icon-only="true"
      :is-disabled="!dictation.isSupported"
      :onClick="dictation.toggle">
      <template v-if="!dictation.isListening" #icon>
        <Icon icon="microphone" :size="size" />
      </template>
    </Button>
  </span>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatDictationButton.tsx（209 行）

/**
 * @file ChatDictationButton.vue
 * @input props: dictation / size / isHiddenWhenUnsupported / label / xstyle /
 *   className / style
 * @output 语音输入切换按钮：空闲显示麦克风，聆听时用音量驱动的均衡器条替换。
 *   稳定类 `.astryx-chat-dictation-button`（外层 span）。
 * @position UI 组件；通常放在 ChatComposer 的 sendActions 槽。
 *
 * 关键行为（逐条照抄官方）：
 * - `isHiddenWhenUnsupported` 默认 true，不支持 SpeechRecognition 时返回 null；
 * - 聆听态：5 条 `scaleY` 条（`Math.pow(band/0.2, 0.5)` 提升可视性），
 *   音量 >= 0.2 时向语义 error 色混合（color-mix），随削波程度加深；
 * - 按钮是 ghost + icon-only，聆听态不渲染麦克风图标；
 * - 标签：聆听时 "Stop dictation"，否则 "Start dictation"。
 */

import {computed, ref} from 'vue';
import {devPropError} from '../../composables/devWarning';
import {useElementRef} from '../../composables/useMergedRefs';
import {themeProps, toStyle} from '../../utils';
import {useMergedRootProps} from './chatInternals';
import {Button} from '../Button';
import {Icon} from '../Icon';
import {useChatTranslate} from './i18n';
import type {ChatDictationButtonProps} from './ChatDictationButton.types';

const translate = useChatTranslate();

defineOptions({name: 'AstryxChatDictationButton', inheritAttrs: false});

const el = ref<HTMLSpanElement | null>(null);
defineExpose({el});

const rootProps = useMergedRootProps(() => themeProps('chat-dictation-button', {}));

const props = withDefaults(defineProps<ChatDictationButtonProps>(), {
  size: 'md',
  isHiddenWhenUnsupported: true,
  label: undefined,
});

useElementRef(() => el.value, () => props.elementRef);

const BAR_COUNT = 5;
const BAR_MIN_SCALE = 0.08;

const SIZE_CONFIG = {
  sm: {barWidth: 2, barGap: 1.5, barMaxHeight: 14},
  md: {barWidth: 2.5, barGap: 2, barMaxHeight: 18},
} as const;

const shouldRender = computed(() => {
  if (import.meta.env.DEV && props.dictation == null) {
    throw devPropError(
      'ChatDictationButton',
      'dictation',
      'is required: the value of useSpeechRecognition(), for example dictation={dictation}.',
    );
  }
  return !(props.isHiddenWhenUnsupported && !props.dictation.isSupported);
});

const accessibleLabel = computed(
  () =>
    props.label ??
    (props.dictation.isListening
      ? translate('@astryx.chatDictationButton.stopDictation')
      : translate('@astryx.chatDictationButton.startDictation')),
);

const boostedBands = computed(() =>
  props.dictation.bands.map(band => Math.min(Math.pow(band / 0.2, 0.5), 1)),
);

const sizeConfig = computed(() => SIZE_CONFIG[props.size]);
const barGap = computed(() => sizeConfig.value.barGap);
const barMaxHeight = computed(() => sizeConfig.value.barMaxHeight);

const barColor = computed(() => {
  const rawVolume = props.dictation.volume;
  if (rawVolume >= 0.2) {
    const clippingStrength = Math.min((rawVolume - 0.2) / 0.1, 1) * 100;
    return `color-mix(in srgb, var(--color-accent), var(--color-error) ${clippingStrength}%)`;
  }
  return 'var(--color-accent)';
});

function barStyle(level: number): Record<string, string> {
  const scale = BAR_MIN_SCALE + level * (1 - BAR_MIN_SCALE);
  return {
    width: `${sizeConfig.value.barWidth}px`,
    height: '100%',
    backgroundColor: barColor.value,
    transform: `scaleY(${scale})`,
  };
}

</script>

<style>
@layer astryx-base {
  .astryx-chat-dictation-button {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .astryx-chat-dictation-button__bars {
    position: absolute;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    z-index: 1;
  }
  .astryx-chat-dictation-button__bar {
    border-radius: var(--radius-full);
    transform-origin: center;
    transition-property: transform, background-color;
    transition-duration: calc(0.06s * (1 - var(--_astryx-reduced-motion, 0)));
    transition-timing-function: ease-out;
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-chat-dictation-button__bar {
      transition-duration: 0s;
    }
  }
}
</style>
