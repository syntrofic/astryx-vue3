<template>
  <HoverCard placement="above" alignment="start" :has-hover-indication="false">
    <Badge
      :label="label"
      variant="neutral"
      @pointerdown="handlePointerDown"
      @mousedown="handleMouseDown" />
    <template #content>
      <div class="astryx-chat-pasted-text-token__preview">
        <div class="astryx-chat-pasted-text-token__preview-text">{{ text }}</div>
        <div class="astryx-chat-pasted-text-token__footer">
          <span class="astryx-chat-pasted-text-token__meta">{{ label }}</span>
          <Button
            v-if="onExpand != null"
            :label="expandLabel"
            variant="ghost"
            size="sm"
            @click="onExpand" />
        </div>
      </div>
    </template>
  </HoverCard>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatPastedTextToken.tsx（135 行）

/**
 * @file ChatPastedTextToken.vue
 * @input props: text / onExpand
 * @output 长粘贴文本的内联 token：Badge 触发器 + HoverCard 预览（截断文本 +
 *   字符/行数标签 + Expand 按钮）。内部组件（官方 index.ts 不导出）。
 * @position ChatComposerInput 的 token portal 内容；官方隐藏组件。
 *
 * 已实现 `useTapStop('mousedown')` 的等价行为（官方 Layer/useTouchTrigger）：
 * 触摸/笔按下后浏览器合成的 mousedown 被 preventDefault，token 外的 composer
 * 因此不抢焦点/光标（触摸设备上不会在预览盖上来时弹出软键盘）；点击仍到达
 * HoverCard 的触发器，鼠标按下仍正常放置光标。
 *
 * 未移植（docs/parity/Chat.md 登记，TEMP-PENDING）：
 * - 预览文字使用官方实现的 `--code` 字族与 240px 滚动上限。
 */

import {computed} from 'vue';
import {HoverCard} from '../HoverCard';
import {Badge} from '../Badge';
import {Button} from '../Button';
import {formatPastedTextLabel, useChatTranslate} from './i18n';

const translate = useChatTranslate();

defineOptions({name: 'ChatPastedTextToken'});

const props = withDefaults(
  defineProps<{
    /** The full pasted text. */
    text: string;
    /** Called when the user clicks Expand — dissolves the token into editable text. */
    onExpand?: () => void;
  }>(),
  {onExpand: undefined},
);

const label = computed(() => formatPastedTextLabel(props.text, translate));
const expandLabel = computed(() => translate('@astryx.chat.pastedText.expand'));

// ---------------------------------------------------------------------------
// useTapStop('mousedown')（官方 Layer/useTouchTrigger 子集）
// ---------------------------------------------------------------------------
/** 触摸/笔指针类型：它们的点按会合成一次 mousedown。 */
const TOUCH_POINTER_TYPES = new Set(['touch', 'pen']);
let pressIsTap = false;

function handlePointerDown(event: PointerEvent): void {
  pressIsTap = TOUCH_POINTER_TYPES.has(event.pointerType);
}

function handleMouseDown(event: MouseEvent): void {
  if (pressIsTap) {
    // 取消浏览器为触摸点按合成的那次鼠标按下：composer 不取焦点/光标。
    event.preventDefault();
  }
  pressIsTap = false;
}
</script>

<style>
@layer astryx-base {
  .astryx-chat-pasted-text-token__preview {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-2);
    max-width: 480px;
  }
  .astryx-chat-pasted-text-token__preview-text {
    font-family: var(--font-family-code);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-primary);
    white-space: pre-wrap;
    word-break: break-word;
    max-height: 240px;
    overflow-y: auto;
  }
  .astryx-chat-pasted-text-token__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-2);
  }
  .astryx-chat-pasted-text-token__meta {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
  }
}
</style>
