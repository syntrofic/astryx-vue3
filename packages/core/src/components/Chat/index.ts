// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/index.ts（114 行）

/**
 * @file Chat 家族导出
 * @input 14 个公开组件 + hooks + 类型
 * @output 与官方 `src/Chat/index.ts` 对齐的导出集合（差异见 README / parity 文档）
 * @position `@syntrofic/core/Chat` 子路径入口；由 packages/core/src/index.ts 统一再导出。
 *
 * 与官方导出集合的差异（均为「尚未移植」而非改名，登记见 docs/parity/Chat.md）：
 * - `ChatComposerInput` 的 `handleRef`（React ref）→ Vue 模板 ref +
 *   `defineExpose`，因此不导出 handleRef 相关类型。
 */

export {default as ChatComposer} from './ChatComposer.vue';
export type {
  ChatComposerProps,
  ChatComposerStatus,
  ChatComposerDensity,
} from './ChatComposer.types';

export {default as ChatSendButton} from './ChatSendButton.vue';
export type {ChatSendButtonProps} from './ChatSendButton.types';

export {default as ChatComposerDrawer} from './ChatComposerDrawer.vue';
export type {ChatComposerDrawerProps} from './ChatComposerDrawer.types';

export {default as ChatComposerInput} from './ChatComposerInput.vue';
export {default as ChatComposerTokenElement} from './ChatComposerTokenElement.vue';
export type {
  ChatComposerInputProps,
  ChatComposerInputHandle,
  ChatComposerTokenElementProps,
  ChatComposerTrigger,
  ChatComposerTriggerItem,
} from './ChatComposerInput.types';
export type {
  ChatComposerToken,
  ChatComposerTokenBadge,
  ChatComposerTokenCustom,
} from './chatComposerToken';

export {default as ChatTokenizedText} from './ChatTokenizedText.vue';
export type {ChatTokenizedTextProps} from './ChatTokenizedText.types';

export {default as ChatMessageList} from './ChatMessageList.vue';
export type {ChatMessageListProps} from './ChatMessageList.types';

export {default as ChatMessage} from './ChatMessage.vue';
export type {ChatMessageProps} from './ChatMessage.types';

export {default as ChatMessageBubble} from './ChatMessageBubble.vue';
export type {
  ChatMessageBubbleProps,
  ChatMessageBubbleVariant,
} from './ChatMessageBubble.types';

export {default as ChatMessageMetadata} from './ChatMessageMetadata.vue';
export type {
  ChatMessageMetadataProps,
  ChatMessageStatus,
} from './ChatMessageMetadata.types';

export {default as ChatSystemMessage} from './ChatSystemMessage.vue';
export type {
  ChatSystemMessageProps,
  ChatSystemMessageVariant,
} from './ChatSystemMessage.types';

export {useChatStreamScroll} from './useChatStreamScroll';
export type {
  ChatScrollToBottomOptions,
  UseChatStreamScrollOptions,
  UseChatStreamScrollReturn,
} from './useChatStreamScroll';
export {useChatNewMessages} from './useChatNewMessages';
export type {
  UseChatNewMessagesOptions,
  UseChatNewMessagesReturn,
} from './useChatNewMessages';

export {useChatPasteAsToken} from './useChatPasteAsToken';
export type {
  UseChatPasteAsTokenOptions,
  UseChatPasteAsTokenReturn,
} from './useChatPasteAsToken';

export type {ChatMessageSender, ChatDensity} from './ChatContext';
export {useChatLayoutContext, useChatComposerContext} from './ChatContext';
export type {
  ChatComposerContextValue,
  ChatComposerInputControl,
} from './ChatContext';

export {default as ChatToolCalls} from './ChatToolCalls.vue';
export type {
  ChatToolCallsProps,
  ChatToolCallItem,
  ChatToolCallStatus,
} from './ChatToolCalls.types';

export {default as ChatLayout} from './ChatLayout.vue';
export {default as ChatLayoutScrollButton} from './ChatLayoutScrollButton.vue';
export type {ChatLayoutScrollButtonProps} from './ChatLayoutScrollButton.types';
export type {ChatLayoutProps} from './ChatLayout.types';

export {useSpeechRecognition} from './useSpeechRecognition';
export type {
  UseSpeechRecognitionOptions,
  UseSpeechRecognitionReturn,
} from './useSpeechRecognition';

export {useChatDictation} from './useChatDictation';
export type {
  UseChatDictationOptions,
  UseChatDictationReturn,
} from './useChatDictation';

export {default as ChatDictationButton} from './ChatDictationButton.vue';
export type {ChatDictationButtonProps} from './ChatDictationButton.types';

export {useChatComposerTokens} from './useChatComposerTokens';
export type {TokenPortal, UseChatComposerTokensOptions, UseChatComposerTokensReturn} from './useChatComposerTokens';
