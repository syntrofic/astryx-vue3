<template>
  <article
    ref="el"
    v-bind="themeProps('chat-message', {sender, density})"
    :aria-label="messageFromLabel"
    :aria-labelledby="hasName ? nameId : undefined"
    :class="[{'astryx-chat-message--with-avatar': hasAvatar}, props.className]"
    :style="[rootStyle, props.style]">
    <div v-if="hasAvatar" class="astryx-chat-message__avatar">
      <slot name="avatar"><ChatContentNode :content="avatar" /></slot>
    </div>

    <div class="astryx-chat-message__content">
      <div v-if="hasName" :id="nameId" class="astryx-chat-message__name">
        <slot name="name"><ChatContentNode :content="name" /></slot>
      </div>

      <div class="astryx-chat-message__children">
        <slot />
      </div>

      <div v-if="hasMetadata" class="astryx-chat-message__metadata">
        <slot name="metadata"><ChatContentNode :content="metadata" /></slot>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatMessage.tsx（311 行）

/**
 * @file ChatMessage.vue
 * @input props: sender / avatar / name / metadata / density / xstyle /
 *   className / style / data-testid；slots: default / avatar / name / metadata
 * @output 发送者上下文包装器：稳定类 `.astryx-chat-message` +
 *   data-sender / data-density；`role` 无，根元素是 `<article>`，
 *   aria-label / aria-labelledby 逐字符对齐官方。
 * @position Chat 家族核心实现；向子组件 provide ChatMessageContext。
 *
 * 关键行为（逐条照抄官方）：
 * - system 发送者不渲染头像 / 名称 / 元数据槽位，内容居中；
 * - avatar / name / metadata 用官方 `isRenderable()`（null / boolean / '' 不渲染，
 *   数字 0 仍渲染）；
 * - 有 name 时 `<article aria-labelledby={nameId}>`，否则回退 `aria-label`；
 * - root gap 只在有 avatar 时应用（官方 `hasAvatar && rootGap`）；
 * - avatar 顶部偏移由本 article 自身的 `:has([data-chat-name])` 设置
 *   （`--_chat-avatar-offset`），不是兄弟选择器。
 *
 * 已登记偏差：官方 `createLayerScopedContext` 的 Layer 作用域未移植，
 * 上下文用普通 provide/inject（见 docs/parity/Chat.md）。
 */

import {computed, provide, ref, toRef, useId, useSlots} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {ChatContentNode} from './ChatContentNode';
import {
  ChatListContext,
  ChatMessageContext,
  useChatListContext,
} from './ChatContext';
import {isRenderable} from './chatInternals';
import {useChatTranslate} from './i18n';
import type {ChatMessageProps} from './ChatMessage.types';
import type {ChatDensity} from './ChatContext';

const translate = useChatTranslate();

defineOptions({name: 'AstryxChatMessage'});

const el = ref<HTMLElement | null>(null);
defineExpose({el});

const props = defineProps<ChatMessageProps>();
const slots = useSlots();

const listContext = useChatListContext();
const density = computed<ChatDensity>(
  () => props.density ?? listContext?.density ?? 'balanced',
);

// 官方 useMemo({sender, density})：稳定对象 + getter，读取时拿到最新值。
provide(ChatMessageContext, {
  get sender() {
    return props.sender;
  },
  get density() {
    return density.value;
  },
});

const isSystem = computed(() => props.sender === 'system');
const hasAvatar = computed(
  () => !isSystem.value && (slots.avatar != null || isRenderable(props.avatar)),
);
const hasName = computed(
  () => !isSystem.value && (slots.name != null || isRenderable(props.name)),
);
const hasMetadata = computed(
  () => !isSystem.value && (slots.metadata != null || isRenderable(props.metadata)),
);

const nameId = useId();
const messageFromLabel = computed(() =>
  translate('@astryx.chatMessage.messageFrom', {sender: props.sender}),
);

const rootStyle = computed(() => toStyle(props.xstyle));
</script>

<style>
@layer astryx-base {
  .astryx-chat-message {
    display: flex;
    align-items: flex-start;
    max-width: 100%;
    /* 官方 avatarOffset：默认 0px；本 article 内有 name 时让头像对齐名称行。 */
    --_chat-avatar-offset: 0px;
  }
  .astryx-chat-message:has([data-chat-name]) {
    --_chat-avatar-offset: var(--spacing-5);
  }
  .astryx-chat-message[data-sender='assistant'] {
    flex-direction: row;
    justify-content: flex-start;
  }
  .astryx-chat-message[data-sender='user'] {
    flex-direction: row-reverse;
    justify-content: flex-start;
  }
  .astryx-chat-message[data-sender='system'] {
    flex-direction: row;
    justify-content: center;
  }
  .astryx-chat-message--with-avatar[data-density='compact'] {
    gap: var(--spacing-1-5);
  }
  .astryx-chat-message--with-avatar[data-density='balanced'] {
    gap: var(--spacing-2);
  }
  .astryx-chat-message--with-avatar[data-density='spacious'] {
    gap: var(--spacing-3);
  }
  .astryx-chat-message__avatar {
    flex-shrink: 0;
    margin-block-start: var(--_chat-avatar-offset);
  }
  .astryx-chat-message__avatar:empty {
    display: none;
  }
  .astryx-chat-message__content {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }
  .astryx-chat-message[data-sender='system'] .astryx-chat-message__content {
    max-width: 90%;
    align-items: center;
  }
  .astryx-chat-message[data-sender='assistant'] .astryx-chat-message__content {
    align-items: flex-start;
  }
  .astryx-chat-message[data-sender='user'] .astryx-chat-message__content {
    align-items: flex-end;
  }
  .astryx-chat-message__name {
    font-size: var(--text-supporting-size);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-secondary);
    line-height: var(--text-supporting-leading);
    margin-block-end: var(--spacing-1);
  }
  .astryx-chat-message__name:empty {
    display: none;
  }
  .astryx-chat-message__metadata:empty {
    display: none;
  }
  .astryx-chat-message__children {
    display: flex;
    flex-direction: column;
    min-width: 0;
    width: 100%;
  }
  .astryx-chat-message[data-sender='assistant'] .astryx-chat-message__children {
    align-items: flex-start;
  }
  .astryx-chat-message[data-sender='user'] .astryx-chat-message__children {
    align-items: flex-end;
  }
  .astryx-chat-message[data-sender='system'] .astryx-chat-message__children {
    align-items: center;
  }
  .astryx-chat-message[data-density='compact'] .astryx-chat-message__children {
    gap: var(--spacing-0-5);
  }
  .astryx-chat-message[data-density='balanced'] .astryx-chat-message__children {
    gap: var(--spacing-1);
  }
  .astryx-chat-message[data-density='spacious'] .astryx-chat-message__children {
    gap: var(--spacing-1-5);
  }
}
</style>
