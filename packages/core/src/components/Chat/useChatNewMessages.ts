// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/useChatNewMessages.ts

/**
 * @file useChatNewMessages.ts
 * @output useChatNewMessages —— 监听内容尺寸与「最后一条消息」变化
 * @position Chat 家族内部 hook；ChatLayout 消费，也可独立使用。
 *
 * 官方语义：通过 ResizeObserver 观察内容元素；每次尺寸变化调用 onResize
 * （流式增长跟随），并比较最后一个 `.astryx-chat-message`：
 * 出现新消息且当前未锁定时置 hasNewMessages。
 *
 * 内容元素通过 `contentRef` 注册，作为 Vue 模板的函数引用使用。
 */

import {onBeforeUnmount, readonly, ref, toValue, type MaybeRefOrGetter, type Ref} from 'vue';
import {observeResize} from './chatInternals';

export interface UseChatNewMessagesOptions {
  /** Whether the scroll is currently locked (following content). */
  isLocked: MaybeRefOrGetter<boolean>;
  /** Called on every content height change. */
  onResize?: () => void;
}

export interface UseChatNewMessagesReturn {
  /** Whether new messages arrived while the scroll was unlocked. */
  hasNewMessages: Readonly<Ref<boolean>>;
  /** Dismiss the new messages flag. */
  dismiss: () => void;
  /** Attach/detach the observed content element (模板函数 ref). */
  contentRef: (el: HTMLElement | null) => void;
}

export function useChatNewMessages(
  input: MaybeRefOrGetter<UseChatNewMessagesOptions>,
): UseChatNewMessagesReturn {
  const hasNewMessages = ref(false);
  let lastMessage: Element | null = null;
  let cleanup: (() => void) | null = null;
  let element: HTMLElement | null = null;
  let attachment = 0;

  function detach(): void {
    cleanup?.();
    cleanup = null;
  }

  function contentRef(el: HTMLElement | null): void {
    if (el === element) {
      return;
    }
    detach();
    element = el;
    const currentAttachment = ++attachment;
    if (!el) {
      return;
    }
    const unobserve = observeResize(el, () => {
      if (currentAttachment !== attachment) return;
      const {isLocked, onResize} = toValue(input);
      const wasLocked = toValue(isLocked);
      onResize?.();
      if (currentAttachment !== attachment) return;
      const messages = el.getElementsByClassName('astryx-chat-message');
      const last = messages.length > 0 ? messages[messages.length - 1] : null;
      if (last && last !== lastMessage) {
        lastMessage = last;
        if (!wasLocked) {
          hasNewMessages.value = true;
        }
      }
    });
    if (currentAttachment === attachment) cleanup = unobserve;
    else unobserve();
  }

  function dismiss(): void {
    hasNewMessages.value = false;
  }

  onBeforeUnmount(() => {
    contentRef(null);
  });

  return {
    hasNewMessages: readonly(hasNewMessages) as Readonly<Ref<boolean>>,
    dismiss,
    contentRef,
  };
}
