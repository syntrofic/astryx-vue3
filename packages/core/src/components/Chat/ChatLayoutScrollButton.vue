<template>
  <div
    ref="el"
    v-bind="$attrs"
    :class="['astryx-chat-layout-scroll-button__wrapper', props.className]"
    :style="[toStyle(props.xstyle), props.style]">
    <div
      v-bind="themeProps('chat-layout-scroll-button')"
      :inert="!isVisible ? true : undefined"
      :class="[
        'astryx-chat-layout-scroll-button__container',
        isVisible ? 'astryx-chat-layout-scroll-button__container--visible' : 'astryx-chat-layout-scroll-button__container--hidden',
        label ? 'astryx-chat-layout-scroll-button__container--expanded' : 'astryx-chat-layout-scroll-button__container--collapsed',
      ]">
      <Button
        :label="buttonLabel"
        :aria-label="buttonLabel"
        variant="ghost"
        size="md"
        :is-icon-only="!label"
        :on-click="onClick"
        :class="[
          'astryx-chat-layout-scroll-button__button',
          {'astryx-chat-layout-scroll-button__button--with-label': label},
        ]">
        <template #icon><Icon icon="chevronDown" size="md" /></template>
        <template v-if="label">{{ label }}</template>
      </Button>
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatLayoutScrollButton.tsx（188 行）

/**
 * @file ChatLayoutScrollButton.vue
 * @input props: isVisible / label / onClick / xstyle / className / style
 * @output 滚动到底部的浮动胶囊按钮（两层：外层定位行 + 内层可见胶囊）。
 *   稳定类 `.astryx-chat-layout-scroll-button` 挂在**内层胶囊**上
 *   （官方 theming target 是读者看到的绘制面）。
 * @position ChatLayout 的默认滚动按钮，可单独组合。
 *
 * 关键行为（逐条照抄官方）：
 * - 隐藏态：opacity 0 + pointer-events none + `visibility: hidden` +
 *   `max-width: var(--size-element-md)`；`inert` 立即移出焦点顺序，
 *   避免「隐藏按钮仍可聚焦」的 WCAG 2.2 SC 2.4.7 问题；
 * - 有 label 时展开到 max-width 200px，Button 从 icon-only 变为带文本，
 *   aria-label 与可见文本一致；
 * - 内层胶囊 `height: var(--size-element-md)`，与 md Button 高度一致；
 * - 过渡属性包含 visibility，让淡出仍能播放。
 */

import {computed, ref} from 'vue';
import {useElementRef} from '../../composables/useMergedRefs';
import {themeProps, toStyle} from '../../utils';
import {Button} from '../Button';
import {Icon} from '../Icon';
import {useChatTranslate} from './i18n';
import type {ChatLayoutScrollButtonProps} from './ChatLayoutScrollButton.types';

const translate = useChatTranslate();

defineOptions({name: 'AstryxChatLayoutScrollButton', inheritAttrs: false});

const el = ref<HTMLDivElement | null>(null);
defineExpose({el});

const props = defineProps<ChatLayoutScrollButtonProps>();
useElementRef(() => el.value, () => props.elementRef);

const buttonLabel = computed(
  () => props.label ?? translate('@astryx.chatLayoutScrollButton.scrollToBottom'),
);

</script>

<style>
@layer astryx-base {
  .astryx-chat-layout-scroll-button__wrapper {
    display: flex;
    justify-content: center;
    padding-block-end: var(--spacing-3);
  }
  .astryx-chat-layout-scroll-button {
    pointer-events: auto;
    contain: layout style;
    overflow: hidden;
    border-radius: var(--radius-full);
    background-color: var(--color-background-popover);
    box-shadow: var(--shadow-med);
    height: var(--size-element-md);
    transition-property: opacity, transform, max-width, visibility;
    transition-timing-function: var(--ease-standard);
    transition-duration: var(--duration-fast-max);
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-chat-layout-scroll-button {
      transition-duration: 0;
    }
  }
  .astryx-chat-layout-scroll-button__container--hidden {
    opacity: 0;
    pointer-events: none;
    visibility: hidden;
    max-width: var(--size-element-md);
  }
  .astryx-chat-layout-scroll-button__container--visible {
    opacity: 1;
    pointer-events: auto;
    visibility: visible;
  }
  .astryx-chat-layout-scroll-button__container--collapsed {
    max-width: var(--size-element-md);
  }
  .astryx-chat-layout-scroll-button__container--expanded {
    max-width: 200px;
  }
  .astryx-chat-layout-scroll-button__button {
    --radius-element: var(--radius-full);
    white-space: nowrap;
    padding-inline: var(--spacing-2);
  }
  .astryx-chat-layout-scroll-button__button--with-label {
    padding-inline-end: var(--spacing-3);
  }
}
</style>
