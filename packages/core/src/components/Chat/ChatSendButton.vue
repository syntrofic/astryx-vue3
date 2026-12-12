<template>
  <Button
    ref="button"
    v-bind="$attrs"
    :onClick="handleClick"
    :label="label"
    :variant="isStopShown ? 'secondary' : 'primary'"
    :size="size"
    :is-icon-only="true"
    :is-disabled="!isStopShown && isDisabled"
    :class="['astryx-chat-send-button', props.className]"
    :style="[toStyle(props.xstyle), props.style]">
    <template #icon>
      <ChatIconNode v-if="isStopShown" :node="props.stopIcon ?? defaultStopIcon" />
      <ChatIconNode v-else-if="props.sendIcon !== undefined" :node="props.sendIcon" />
      <ComponentIcon v-else slot="chat-send-button-send" fallback="arrowUp" color="inherit" />
    </template>
  </Button>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatSendButton.tsx（140 行）

/**
 * @file ChatSendButton.vue
 * @input props: isStopShown / isDisabled / onSend / onStop / sendIcon /
 *   stopIcon / size / xstyle / className / style / onClick
 * @output 圆形发送/停止切换按钮。稳定类 `.astryx-chat-send-button`（挂在
 *   Button 根元素上，与官方 mergeProps 的顺序一致）。
 * @position 独立组件；ChatComposer 的默认发送按钮。
 *
 * 关键行为（逐条照抄官方）：
 * - 从 ChatComposerContext 读 isStopShown / canSend / onSubmit / onStop，
 *   全部可被同名 props 覆盖（可单独使用）；
 * - send 态：accent/primary + arrowUp 图标，无可发送内容时 disabled；
 * - stop 态：secondary + stop 图标，调用 onStop；
 * - 调用方 onClick 在动作之后执行（官方 composeEventHandlers 顺序）；
 * - 圆形半径：`--_button-radius: var(--radius-full)` + 回退
 *   `border-radius: var(--_button-radius, var(--radius-full))`。
 */

import {computed, useTemplateRef} from 'vue';
import {toStyle} from '../../utils';
import {Button} from '../Button';
import {ComponentIcon, useIcon} from '../Icon';
import {ChatIconNode} from './ChatIconNode';
import {useChatComposerContext} from './ChatContext';
import {useChatTranslate} from './i18n';
import type {ChatSendButtonProps} from './ChatSendButton.types';


const translate = useChatTranslate();

defineOptions({name: 'AstryxChatSendButton', inheritAttrs: false});

const props = withDefaults(defineProps<ChatSendButtonProps>(), {
  isStopShown: undefined,
  isDisabled: undefined,
  onSend: undefined,
  onStop: undefined,
  sendIcon: undefined,
  stopIcon: undefined,
  size: 'md',
});

const context = useChatComposerContext();
const button = useTemplateRef<{el: HTMLButtonElement | null}>('button');
defineExpose({el: computed(() => button.value?.el ?? null)});

const isStopShown = computed(() => props.isStopShown ?? context?.isStopShown ?? false);
const isDisabled = computed(() => props.isDisabled ?? !(context?.canSend ?? false));
const onStop = computed(() => props.onStop ?? context?.onStop);

const defaultStopIcon = useIcon('stop');
const label = computed(() =>
  isStopShown.value
    ? translate('@astryx.chatSendButton.stop')
    : translate('@astryx.chatSendButton.send'),
);

function handleClick(event: MouseEvent): void {
  if (isStopShown.value) {
    onStop.value?.();
  } else if (props.onSend != null) {
    props.onSend();
  } else {
    context?.onSubmit(context.value);
  }
  if (!event.defaultPrevented) props.onClick?.(event);
}
</script>

<style>
@layer astryx-base {
  /* 官方 styles.root（xstyle 合并到 Button 根元素上） */
  .astryx-chat-send-button {
    --_button-radius: var(--radius-full);
    border-radius: var(--_button-radius, var(--radius-full));
    flex-shrink: 0;
  }
}
</style>
