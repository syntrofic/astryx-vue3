<template>
  <div
    v-if="hasName"
    :data-chat-name="true"
    :class="['astryx-chat-message-bubble__name-row', padModifier, {'astryx-chat-message-bubble__name-row--align-end': isUser}]">
    <slot name="name"><ChatContentNode :content="name" /></slot>
  </div>

  <div
    ref="el"
    v-bind="rootProps"
    :class="[
      {'astryx-chat-message-bubble--sized': width != null},
      charClass,
      groupClass,
      props.className,
    ]"
    :style="[sizingStyle, toStyle(props.xstyle), props.style]">
    <slot />
  </div>

  <div
    v-if="hasMetadata"
    :class="[
      'astryx-chat-message-bubble__metadata',
      padModifier,
      {'astryx-chat-message-bubble__metadata--align-end': isUser},
    ]">
    <slot name="metadata"><ChatContentNode :content="metadata" /></slot>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatMessageBubble.tsx（346 行）

/**
 * @file ChatMessageBubble.vue
 * @input props: variant / name / metadata / group / width / xstyle / className /
 *   style / data-testid；slots: default / name / metadata
 * @output 气泡内容容器（Fragment 根：名称行 + 气泡 + 元数据行）。稳定类
 *   `.astryx-chat-message-bubble` + data-sender / data-variant / data-density。
 * @position Chat 家族组件；从 ChatMessageContext 读 sender / density。
 *
 * 关键行为（逐条照抄官方）：
 * - sender 缺省 assistant、density 缺省 balanced；
 * - ghost 变体覆盖填充色，并 `padding-block: 0`；
 * - compact 用 `--radius-container` 覆盖气泡圆角；
 * - group 只收紧「发送者一侧」的逻辑角；
 * - name / metadata 用 `isRenderable()` 判定；名前行有 `data-chat-name`
 *   （ChatMessage 的 `:has([data-chat-name])` 依赖它对齐头像）；
 * - `width` 动态值镜像官方「类 + CSS 变量」形态（`--astryx-chat-message-bubble-width`）。
 */

import {computed, ref, useSlots} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {useMergedRootProps} from './chatInternals';
import {ChatContentNode} from './ChatContentNode';
import {useChatMessageContext} from './ChatContext';
import {isRenderable} from './chatInternals';
import type {ChatMessageBubbleProps} from './ChatMessageBubble.types';

defineOptions({name: 'AstryxChatMessageBubble', inheritAttrs: false});

const el = ref<HTMLDivElement | null>(null);
defineExpose({el});

const rootProps = useMergedRootProps(() => themeProps('chat-message-bubble', {sender: sender.value, variant: props.variant, density: density.value}));

const props = withDefaults(defineProps<ChatMessageBubbleProps>(), {
  variant: 'filled',
});
const slots = useSlots();

const msgContext = useChatMessageContext();
const sender = computed(() => msgContext?.sender ?? 'assistant');
const density = computed(() => msgContext?.density ?? 'balanced');
const isUser = computed(() => sender.value === 'user');

const hasName = computed(() => slots.name != null || isRenderable(props.name));
const hasMetadata = computed(
  () => slots.metadata != null || isRenderable(props.metadata),
);

/** 密度对应的内间距修饰类（名前行 / 元数据行 / 气泡本体共用同一刻度）。 */
const padModifier = computed(
  () => `astryx-chat-message-bubble__pad--${density.value}`,
);

const charClass = computed(() => {
  const classes: string[] = [];
  if (props.variant === 'ghost') {
    classes.push('astryx-chat-message-bubble--ghost');
  } else {
    classes.push(`astryx-chat-message-bubble--${isUser.value ? 'user' : 'assistant'}`);
  }
  return classes;
});

const groupClass = computed(() =>
  props.group == null
    ? null
    : `astryx-chat-message-bubble--group-${props.group}-${isUser.value ? 'user' : 'assistant'}`,
);

const sizingStyle = computed(() =>
  props.width == null
    ? undefined
    : {
        // 官方 StyleX 动态样式：数字 width 自动补 px（parity:dom 的 @style 判据）。
        '--astryx-chat-message-bubble-width':
          typeof props.width === 'number' ? `${props.width}px` : String(props.width),
      },
);
</script>

<style>
@layer astryx-base {
  .astryx-chat-message-bubble {
    display: flex;
    flex-direction: column;
    max-width: max(80%, 280px);
    border-radius: var(--radius-chat);
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    overflow-wrap: break-word;
    word-break: break-word;
  }
  .astryx-chat-message-bubble[data-density='compact'] {
    padding-block: var(--spacing-3);
    padding-inline: var(--spacing-4);
  }
  .astryx-chat-message-bubble[data-density='balanced'] {
    padding-block: var(--spacing-3);
    padding-inline: var(--spacing-4);
  }
  .astryx-chat-message-bubble[data-density='spacious'] {
    padding-block: var(--spacing-4);
    padding-inline: var(--spacing-5);
  }
  .astryx-chat-message-bubble[data-density='compact'] {
    border-radius: var(--radius-container);
  }
  .astryx-chat-message-bubble--assistant {
    background-color: var(--color-neutral);
    color: var(--color-text-primary);
  }
  .astryx-chat-message-bubble--user {
    background-color: var(--color-neutral);
    color: var(--color-text-primary);
  }
  /* 官方 styles.ghost 在 density 样式之后应用（同属性后者胜出）；
     Vue 侧 density 规则是 `[data-density='…']`(0,2,0)，单类 ghost(0,1,0) 会被反压
     → 复合选择器（0,3,0）显式表达覆盖方向。 */
  .astryx-chat-message-bubble[data-density].astryx-chat-message-bubble--ghost {
    background-color: transparent;
    color: var(--color-text-primary);
    padding-block: 0;
  }
  /* 官方 groupFirstAssistant / groupMiddleAssistant / groupLastAssistant */
  .astryx-chat-message-bubble--group-first-assistant {
    border-end-start-radius: var(--radius-inner);
  }
  .astryx-chat-message-bubble--group-middle-assistant {
    border-start-start-radius: var(--radius-inner);
    border-end-start-radius: var(--radius-inner);
  }
  .astryx-chat-message-bubble--group-last-assistant {
    border-start-start-radius: var(--radius-inner);
  }
  /* 官方 groupFirstUser / groupMiddleUser / groupLastUser */
  .astryx-chat-message-bubble--group-first-user {
    border-end-end-radius: var(--radius-inner);
  }
  .astryx-chat-message-bubble--group-middle-user {
    border-start-end-radius: var(--radius-inner);
    border-end-end-radius: var(--radius-inner);
  }
  .astryx-chat-message-bubble--group-last-user {
    border-start-end-radius: var(--radius-inner);
  }
  .astryx-chat-message-bubble--sized {
    width: var(--astryx-chat-message-bubble-width);
    max-width: none;
  }
  .astryx-chat-message-bubble__name-row {
    height: var(--spacing-5);
    display: flex;
    align-items: center;
    margin-block-end: calc(-1 * var(--spacing-1-5));
  }
  .astryx-chat-message-bubble__metadata {
    margin-block-start: calc(-1 * var(--spacing-1-5));
  }
  .astryx-chat-message-bubble__pad--compact {
    padding-inline: var(--spacing-4);
  }
  .astryx-chat-message-bubble__pad--balanced {
    padding-inline: var(--spacing-4);
  }
  .astryx-chat-message-bubble__pad--spacious {
    padding-inline: var(--spacing-5);
  }
  .astryx-chat-message-bubble__name-row--align-end {
    text-align: end;
  }
  .astryx-chat-message-bubble__metadata--align-end {
    text-align: end;
  }
}
</style>
