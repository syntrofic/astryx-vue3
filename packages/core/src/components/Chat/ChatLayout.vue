<template>
  <div
    ref="rootEl"
    v-bind="rootProps"
    :class="[{'astryx-chat-layout__root--scrollable': isSelfScrolling}, props.className]"
    :style="[toStyle(props.xstyle), props.style]">
    <!-- Message area -->
    <div
      ref="messagesEl"
      :class="[
        'astryx-chat-layout__message-area',
        `astryx-chat-layout__message-area--${density}`,
        {'astryx-chat-layout__message-area--end-room': endRoom > 0},
      ]"
      :style="endRoomStyle">
      <slot>
        <div v-if="$slots['empty-state'] || emptyState" class="astryx-chat-layout__empty">
          <slot name="empty-state"><ChatContentNode :content="emptyState" /></slot>
        </div>
      </slot>
    </div>

    <!-- Dock container — sticky/fixed, holds blur + scroll button + composer -->
    <div
      ref="dockEl"
      :class="[
        'astryx-chat-layout__dock-container',
        isSelfScrolling
          ? 'astryx-chat-layout__dock-container--sticky'
          : 'astryx-chat-layout__dock-container--fixed',
        {'astryx-chat-layout__dock-container--lifted': lift > 0},
      ]"
      :style="liftStyle">
      <!-- Scroll-to-bottom button -->
      <ChatLayoutScrollButton
        v-if="scrollButton === undefined"
        :is-visible="scroll.isScrolledUp.value || newMsgs.hasNewMessages.value"
        :label="newMsgs.hasNewMessages.value ? newMessagesLabel : undefined"
        :on-click="handleScrollButtonClick" />
      <template v-else-if="scrollButton !== null">
        <slot name="scroll-button"><ChatContentNode :content="scrollButton" /></slot>
      </template>

      <!-- Frosted glass layer -->
      <div
        :class="['astryx-chat-layout__blur-layer', `astryx-chat-layout__blur-layer--${density}`]" />

      <!-- The composer's region. Under a finger in a top-level page,
           useChatKeyboard makes it a group with no name. -->
      <div
        ref="composerEl"
        :class="['astryx-chat-layout__dock', `astryx-chat-layout__dock--${density}`]">
        <div :class="['astryx-chat-layout__dock-inner', `astryx-chat-layout__dock-inner--${density}`]">
          <slot name="composer"><ChatContentNode :content="composer" /></slot>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatLayout.tsx（502 行）+ useChatKeyboard（键盘子集）

/**
 * @file ChatLayout.vue
 * @input props: composer / emptyState / scrollButton / scrollRef / density /
 *   xstyle / className / style；slots: default / composer / empty-state / scroll-button
 * @output 完整聊天界面布局外壳：消息区随页面流滚动，composer 固定在底部毛玻璃
 *   dock 中；自动滚动与滚动到底部按钮已接线。稳定类 `.astryx-chat-layout` +
 *   data-density。
 * @position Chat 家族布局组件；向子组件 provide ChatLayoutContext（滚动容器 /
 *   内容观察点）与 KeyboardSurfaceContext。
 *
 * 关键行为（逐条照抄官方）：
 * - root 是 flex column；messageArea `flex-grow:1; flex-shrink:0`，dock 在流内
 *   （self-scroll）或 `position: fixed`（外部 scrollRef）；
 * - 默认插入 ChatLayoutScrollButton：`isVisible = isScrolledUp || hasNewMessages`，
 *   有新消息时 label 取 "New messages"；点击先 dismiss 再滚到底；
 * - `scrollButton === null` 隐藏按钮；其它值覆盖默认元素；
 * - 空状态只在 children 为空（null / undefined / false / []）时渲染；
 * - fixed dock 时用 ResizeObserver 把 dock 高度加进 messageArea 的 end padding，
 *   保证最新消息停在 dock 上方；
 * - density 控制消息区最大宽度、blur 高度与 dock 内边距。
 *
 */

import {computed, provide, ref, watch} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {useMergedRootProps} from './chatInternals';
import {ChatContentNode} from './ChatContentNode';
import ChatLayoutScrollButton from './ChatLayoutScrollButton.vue';
import {ChatLayoutContext, KeyboardSurfaceContext} from './ChatContext';
import {useChatStreamScroll} from './useChatStreamScroll';
import {useChatKeyboard} from './useChatKeyboard';
import {useChatNewMessages} from './useChatNewMessages';
import {observeResize} from './chatInternals';
import {useChatTranslate} from './i18n';
import type {ChatLayoutProps} from './ChatLayout.types';

const translate = useChatTranslate();

defineOptions({name: 'AstryxChatLayout', inheritAttrs: false});

const rootProps = useMergedRootProps(() => themeProps('chat-layout', {density: props.density}));

const props = withDefaults(defineProps<ChatLayoutProps>(), {
  composer: undefined,
  emptyState: undefined,
  scrollButton: undefined,
  scrollRef: undefined,
  density: 'balanced',
});

const rootEl = ref<HTMLDivElement | null>(null);
defineExpose({el: rootEl});
const dockEl = ref<HTMLElement | null>(null);
const messagesEl = ref<HTMLElement | null>(null);
const composerEl = ref<HTMLElement | null>(null);

const isSelfScrolling = computed(() => props.scrollRef == null);
const scrollContainerRef = computed<HTMLElement | null>(
  () => props.scrollRef == null ? rootEl.value : props.scrollRef.value,
);

// --- Default scroll behavior ---
const scroll = useChatStreamScroll({scrollRef: scrollContainerRef});
const newMsgs = useChatNewMessages({
  isLocked: scroll.isLocked,
  onResize: scroll.scrollIfLocked,
});

// --- Software keyboard（官方 useChatKeyboard：lift + ride） -----------------
// 布局跟随键盘高度；粗指针 + Chrome 上 dock / 消息区骑 Gboard 的 slide 曲线
// （guide 的 transition）。触摸焦点接管和 Done park 使用共享键盘模块。
const keyboard = useChatKeyboard({
  rootRef: rootEl,
  scrollRef: scrollContainerRef,
  isSelfScrolling,
  dockRef: dockEl,
  messagesRef: messagesEl,
  composerRef: composerEl,
  isLocked: scroll.isLocked,
  scrollToBottom: scroll.scrollToBottom,
});
const lift = keyboard.lift;

// --- Fixed dock's height ---
const dockHeight = ref(0);
watch([dockEl, isSelfScrolling], ([dock, selfScrolling], _, onCleanup) => {
  if (dock == null || selfScrolling) return;
  onCleanup(observeResize(dock, entry => {
    const height =
      entry.borderBoxSize?.[0]?.blockSize ?? dock.getBoundingClientRect().height;
    dockHeight.value = Math.round(height);
  }));
}, {flush: 'post'});

const endRoom = computed(() => lift.value + (isSelfScrolling.value ? 0 : dockHeight.value));

const endRoomStyle = computed(() =>
  endRoom.value > 0
    ? {'--astryx-chat-layout-message-end-room': `calc(var(--spacing-6) + ${endRoom.value}px)`}
    : undefined,
);

const liftStyle = computed(() =>
  lift.value > 0 ? {'--astryx-chat-layout-dock-lift': `${lift.value}px`} : undefined,
);

const newMessagesLabel = computed(() => translate('@astryx.chatLayout.newMessages'));

function handleScrollButtonClick(): void {
  newMsgs.dismiss();
  scroll.scrollToBottom();
}

// --- Layout context ---
provide(ChatLayoutContext, {
  scrollContainerRef,
  contentRef: newMsgs.contentRef,
});
provide(KeyboardSurfaceContext, true);

</script>

<style>
@layer astryx-base {
  .astryx-chat-layout {
    position: relative;
    container-type: inline-size;
    min-height: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
  }
  .astryx-chat-layout__root--scrollable {
    overflow-y: auto;
    overflow-x: hidden;
  }
  .astryx-chat-layout__message-area {
    display: flex;
    flex-direction: column;
    margin-inline: auto;
    flex-grow: 1;
    flex-shrink: 0;
    flex-basis: auto;
    padding-block-end: var(--spacing-6);
    width: 100%;
    max-width: 100%;
    padding-inline: 0;
  }
  .astryx-chat-layout__message-area--end-room {
    padding-block-end: var(--astryx-chat-layout-message-end-room);
  }
  .astryx-chat-layout__empty {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1;
    min-height: 200px;
  }
  .astryx-chat-layout__dock-container {
    bottom: 0;
    inset-inline-start: 0;
    inset-inline-end: 0;
    z-index: 0;
    isolation: isolate;
    pointer-events: none;
    flex-shrink: 0;
  }
  .astryx-chat-layout__dock-container--fixed {
    position: fixed;
  }
  .astryx-chat-layout__dock-container--sticky {
    position: sticky;
  }
  .astryx-chat-layout__dock-container--lifted {
    bottom: var(--astryx-chat-layout-dock-lift);
  }
  .astryx-chat-layout__blur-layer {
    position: absolute;
    bottom: 0;
    inset-inline-start: 0;
    inset-inline-end: 0;
    pointer-events: none;
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    height: 100px;
    mask-image: linear-gradient(to bottom, transparent, black 36px);
    -webkit-mask-image: linear-gradient(to bottom, transparent, black 36px);
  }
  .astryx-chat-layout__blur-layer--compact {
    height: 80px;
    mask-image: linear-gradient(to bottom, transparent, black 24px);
    -webkit-mask-image: linear-gradient(to bottom, transparent, black 24px);
  }
  .astryx-chat-layout__blur-layer--balanced {
    height: 100px;
    mask-image: linear-gradient(to bottom, transparent, black 36px);
    -webkit-mask-image: linear-gradient(to bottom, transparent, black 36px);
  }
  .astryx-chat-layout__blur-layer--spacious {
    height: 120px;
    mask-image: linear-gradient(to bottom, transparent, black 48px);
    -webkit-mask-image: linear-gradient(to bottom, transparent, black 48px);
  }
  .astryx-chat-layout__dock {
    position: relative;
    z-index: 1;
    pointer-events: auto;
    padding-inline: var(--spacing-3);
    padding-block-end: var(--spacing-3);
  }
  .astryx-chat-layout__dock:focus-visible {
    outline-offset: calc(-1 * var(--focus-outline-width));
  }
  .astryx-chat-layout__dock--compact {
    padding-inline: var(--spacing-2);
    padding-block-end: var(--spacing-2);
  }
  .astryx-chat-layout__dock--balanced {
    padding-inline: var(--spacing-3);
    padding-block-end: var(--spacing-3);
  }
  .astryx-chat-layout__dock--spacious {
    padding-inline: var(--spacing-4);
    padding-block-end: var(--spacing-3);
  }
  .astryx-chat-layout__dock-inner {
    margin-inline: auto;
    width: 100%;
    max-width: 100%;
  }
  .astryx-chat-layout__dock-inner--compact {
    max-width: 100%;
  }
  .astryx-chat-layout__dock-inner--balanced {
    max-width: 100%;
  }
  .astryx-chat-layout__dock-inner--spacious {
    max-width: 800px;
  }
  .astryx-chat-layout__message-area--compact {
    max-width: 100%;
    padding-inline: 0;
  }
  .astryx-chat-layout__message-area--balanced {
    max-width: 100%;
    padding-inline: 0;
  }
  .astryx-chat-layout__message-area--spacious {
    max-width: 800px;
    padding-inline: var(--spacing-4);
  }
}
</style>
