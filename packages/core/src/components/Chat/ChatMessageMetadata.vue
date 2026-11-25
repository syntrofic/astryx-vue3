<template>
  <div
    ref="el"
    v-if="hasContent"
    v-bind="rootProps"
    :class="[{'astryx-chat-message-metadata--user': isUser}, props.className]"
    :style="[toStyle(props.xstyle), props.style]">
    <span v-if="hasTimestamp"><slot name="timestamp"><ChatContentNode :content="timestamp" /></slot></span>
    <span v-if="hasTimestamp && (hasFooter || statusConfig != null)">·</span>
    <slot v-if="hasFooter" name="footer"><ChatContentNode :content="footer" /></slot>
    <span v-if="hasFooter && statusConfig != null">·</span>
    <span
      v-if="statusConfig != null"
      :title="statusLabel"
      :aria-label="statusAriaLabel"
      class="astryx-chat-message-metadata__status"
      :class="{
        'astryx-chat-message-metadata__status--error': status === 'error',
        'astryx-chat-message-metadata__status--pulse': status === 'sending',
      }">
      <Icon :icon="statusConfig.icon" size="xsm" color="inherit" />
      <span>{{ statusLabel }}</span>
    </span>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatMessageMetadata.tsx（178 行）

/**
 * @file ChatMessageMetadata.vue
 * @input props: timestamp / footer / status / xstyle / className / style；
 *   slots: timestamp / footer
 * @output 消息元数据行（时间戳 · 页脚 · 状态）。稳定类
 *   `.astryx-chat-message-metadata`；sender 为 user 时整行反向排列。
 * @position Chat 家族组件；通常在 ChatMessage 或 ChatMessageBubble 内组合。
 *
 * 关键行为（逐条照抄官方）：
 * - 无任何内容（时间戳/页脚/状态都缺）时返回 null，不渲染根元素；
 * - 分隔符「·」只在两侧都有内容时出现；
 * - status 用 `STATUS_CONFIG` 的图标 + 英文回退文案；aria-label 为
 *   `Message {status.toLowerCase()}`，title 为状态文案；
 * - error 用 `--color-text-error`，sending 播放 pulse 动画
 *   （prefers-reduced-motion 下 animation-name: none）。
 */

import {computed, ref} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {useMergedRootProps} from './chatInternals';
import {Icon} from '../Icon';
import {ChatContentNode} from './ChatContentNode';
import {useChatMessageContext} from './ChatContext';
import {isRenderable} from './chatInternals';
import {useChatTranslate} from './i18n';
import type {ChatMessageStatus, ChatMessageMetadataProps} from './ChatMessageMetadata.types';
import type {IconName} from '../Icon';

const translate = useChatTranslate();

defineOptions({name: 'AstryxChatMessageMetadata', inheritAttrs: false});

const el = ref<HTMLDivElement | null>(null);
defineExpose({el});

const rootProps = useMergedRootProps(() => themeProps('chat-message-metadata', {}));

const props = defineProps<ChatMessageMetadataProps>();

const STATUS_CONFIG: Record<ChatMessageStatus, {icon: IconName; i18nKey: string}> = {
  sending: {icon: 'clock', i18nKey: '@astryx.chat.status.sending'},
  sent: {icon: 'check', i18nKey: '@astryx.chat.status.sent'},
  delivered: {icon: 'checkDouble', i18nKey: '@astryx.chat.status.delivered'},
  read: {icon: 'checkDouble', i18nKey: '@astryx.chat.status.read'},
  error: {icon: 'error', i18nKey: '@astryx.chat.status.failed'},
};

const msgContext = useChatMessageContext();
const isUser = computed(() => (msgContext?.sender ?? 'assistant') === 'user');

const hasTimestamp = computed(() => isRenderable(props.timestamp));
const hasFooter = computed(() => isRenderable(props.footer));
const statusConfig = computed(() =>
  props.status != null ? STATUS_CONFIG[props.status] : null,
);
const statusLabel = computed(() =>
  statusConfig.value != null ? translate(statusConfig.value.i18nKey) : '',
);
const statusAriaLabel = computed(() =>
  translate('@astryx.chat.messageAriaLabel', {status: statusLabel.value.toLowerCase()}),
);
const hasContent = computed(
  () => hasTimestamp.value || hasFooter.value || statusConfig.value != null,
);
</script>

<style>
@layer astryx-base {
  .astryx-chat-message-metadata {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    margin-block-start: var(--spacing-1);
    font-size: var(--text-supporting-size);
    font-weight: var(--font-weight-normal);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
  }
  .astryx-chat-message-metadata--user {
    flex-direction: row-reverse;
  }
  .astryx-chat-message-metadata:not(.astryx-chat-message-metadata--user) {
    flex-direction: row;
  }
  .astryx-chat-message-metadata__status {
    display: inline-flex;
    align-items: center;
    gap: var(--spacing-1);
  }
  .astryx-chat-message-metadata__status--error {
    color: var(--color-text-error);
  }
  .astryx-chat-message-metadata__status--pulse {
    animation-name: astryx-chat-message-metadata-pulse;
    animation-duration: 1.5s;
    animation-timing-function: ease-in-out;
    animation-iteration-count: infinite;
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-chat-message-metadata__status--pulse {
      animation-name: none;
    }
  }
  @keyframes astryx-chat-message-metadata-pulse {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.5;
    }
  }
}
</style>
