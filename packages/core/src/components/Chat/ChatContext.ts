// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatContext.tsx

/**
 * @file ChatContext.ts
 * @input Vue provide/inject
 * @output ChatMessage / ChatList / ChatComposer / ChatLayout 上下文与类型
 * @position Chat 家族共享上下文；ChatMessage、ChatComposer、ChatComposerInput、
 *   ChatSendButton、ChatMessageList、ChatLayout 消费。
 *
 * Message/list state resets at Layer boundaries. Composer/layout/keyboard
 * state is shared by package copies running on the same Vue runtime.
 */

import {createLayerScopedContext} from '../Layer/layerScopedContext';
import {inject, provide, type InjectionKey, type Ref} from 'vue';
import {followsKeyboard} from '../../composables/keyboardTarget';
import {createSharedContext} from '../../utils/sharedContext';

export type ChatMessageSender = 'user' | 'assistant' | 'system';
export type ChatDensity = 'compact' | 'balanced' | 'spacious';

// =============================================================================
// Message context
// =============================================================================

export interface ChatMessageContextValue {
  sender: ChatMessageSender;
  density: ChatDensity;
}

export const ChatMessageContext = createLayerScopedContext<ChatMessageContextValue | null>(
  'ChatMessageContext',
  1,
  null,
);

export function useChatMessageContext(): ChatMessageContextValue | null {
  return inject(ChatMessageContext, null);
}

// =============================================================================
// List context
// =============================================================================

export interface ChatListContextValue {
  density: ChatDensity;
}

export const ChatListContext = createLayerScopedContext<ChatListContextValue | null>(
  'ChatListContext',
  1,
  null,
);

export function useChatListContext(): ChatListContextValue | null {
  return inject(ChatListContext, null);
}

// =============================================================================
// Composer context
// =============================================================================

/** Imperative surface the composer shell can invoke on its input slot. */
export interface ChatComposerInputControl {
  /** Move keyboard focus into the input. */
  focus: () => void;
}

/** Mutable handle the input slot populates with its control. */
export type ChatComposerInputControlRef = {current: ChatComposerInputControl | null};

export interface ChatComposerContextValue {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  placeholder: string;
  isDisabled: boolean;
  isStopShown: boolean;
  canSend: boolean;
  onStop?: () => void;
  /**
   * Mutable handle the input slot populates with its {@link
   * ChatComposerInputControl}. The shell reads `.current` to focus the input.
   */
  inputControlRef?: ChatComposerInputControlRef;
}

export const ChatComposerContext: InjectionKey<ChatComposerContextValue | null> =
  createSharedContext<ChatComposerContextValue | null>('ChatComposerContext', 1, null).key;

export function useChatComposerContext(): ChatComposerContextValue | null {
  return inject(ChatComposerContext, null);
}

// =============================================================================
// Layout context
// =============================================================================

export interface ChatLayoutContextValue {
  /** Ref to the scrollable container element that wraps the message area. */
  scrollContainerRef: Readonly<Ref<HTMLElement | null>>;
  /** Callback ref for the message list content element. */
  contentRef: (el: HTMLElement | null) => void;
}

export const ChatLayoutContext: InjectionKey<ChatLayoutContextValue | null> =
  createSharedContext<ChatLayoutContextValue | null>('ChatLayoutContext', 1, null).key;

export function useChatLayoutContext(): ChatLayoutContextValue | null {
  return inject(ChatLayoutContext, null);
}

// =============================================================================
// Keyboard surface (ChatLayout's composer region)
// =============================================================================

export const KeyboardSurfaceContext: InjectionKey<boolean> =
  createSharedContext('KeyboardSurfaceContext', 1, false).key;

export function provideKeyboardSurface(value: boolean): void {
  provide(KeyboardSurfaceContext, value);
}

export function useKeyboardSurface(): boolean {
  return inject(KeyboardSurfaceContext, false);
}

/**
 * Focuses `element` the way its surface wants. In a top-level touch page
 * (the keyboard module's `followsKeyboard` gate) focus skips the browser's
 * reveal, which on iOS would scroll the whole page; elsewhere the browser's
 * own focus applies. Matches官方 `keyboardSurface.ts`。
 */
export function focusInKeyboardSurface(
  element: HTMLElement,
  isKeyboardSurface = false,
): void {
  if (isKeyboardSurface && followsKeyboard(element.ownerDocument.defaultView)) {
    element.focus({preventScroll: true});
  } else {
    element.focus();
  }
}
