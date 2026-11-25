<template>
  <div
    ref="el"
    v-if="variant === 'divider'"
    v-bind="rootProps"
    :class="['astryx-chat-system-message__divider-wrap', props.className]"
    :style="[toStyle(props.xstyle), props.style]">
    <Divider>
      <template #label><slot /></template>
    </Divider>
  </div>
  <div
    ref="el"
    v-else
    v-bind="rootProps"
    :class="props.className"
    :style="[toStyle(props.xstyle), props.style]">
    <span class="astryx-chat-system-message__content">
      <span v-if="hasIcon" class="astryx-chat-system-message__icon">
        <slot name="icon"><ChatContentNode :content="icon" /></slot>
      </span>
      <slot />
    </span>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatSystemMessage.tsx（166 行）

/**
 * @file ChatSystemMessage.vue
 * @input props: variant / icon / xstyle / className / style；slots: default / icon
 * @output 居中的系统/通知消息。稳定类 `.astryx-chat-system-message` + data-variant。
 * @position Chat 家族组件；用于日期分隔线、会话开始等非发送者内容。
 *
 * 关键行为（逐条照抄官方）：
 * - `variant="divider"`：外层 `width:100%`，内容交给 Divider 的 label 槽
 *   （divider 变体忽略 icon）；
 * - 默认变体：居中的 inline-flex 内容行，icon 可渲染时渲染图标槽；
 * - 不携带任何 live role（播报由 ChatMessageList 的 log 负责）。
 */

import {computed, ref, useSlots} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {useMergedRootProps} from './chatInternals';
import {Divider} from '../Divider';
import {ChatContentNode} from './ChatContentNode';
import {isRenderable} from './chatInternals';
import type {ChatSystemMessageProps} from './ChatSystemMessage.types';

defineOptions({name: 'AstryxChatSystemMessage', inheritAttrs: false});

const el = ref<HTMLDivElement | null>(null);
defineExpose({el});

const rootProps = useMergedRootProps(() => themeProps('chat-system-message', {variant: props.variant}));

const props = withDefaults(defineProps<ChatSystemMessageProps>(), {
  variant: 'default',
});
const slots = useSlots();

const hasIcon = computed(() => slots.icon != null || isRenderable(props.icon));
</script>

<style>
@layer astryx-base {
  /* 官方只在 default 分支应用 styles.root；divider 分支只应用 styles.dividerWrap
     （width:100%），root 不带居中 flex / padding / 字号（L5：divider 变体
     800×20 → 800×28，多出 padding-block 与 font-size 差异）。 */
  .astryx-chat-system-message[data-variant='default'] {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--spacing-2);
    padding-block: var(--spacing-1);
    font-family: var(--font-family-body);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-weight: var(--font-weight-normal);
    color: var(--color-text-secondary);
    text-align: center;
  }
  .astryx-chat-system-message__divider-wrap {
    width: 100%;
  }
  .astryx-chat-system-message__icon {
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
  }
  .astryx-chat-system-message__content {
    display: inline-flex;
    align-items: center;
    gap: var(--spacing-1-5);
  }
}
</style>
