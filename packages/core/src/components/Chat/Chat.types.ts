// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 @astryxdesign/core@0.7.17 src/Chat/Chat.doc.mjs（家族文档）+ ChatContext.ts

/**
 * @file Chat.types.ts
 * @output 家族级类型面（ChatFamilyName / ChatDensity / ChatMessageSender）
 * @position Chat 目录入口的类型再导出（官方 `Chat` 是文档聚合，无组件 props）。
 */

export type {ChatDensity, ChatMessageSender} from './ChatContext';
export type {ChatLayoutDensity} from './ChatLayout.types';
export type {ChatComposerDensity, ChatComposerStatus} from './ChatComposer.types';
export type {ChatMessageStatus} from './ChatMessageMetadata.types';
export type {ChatToolCallStatus, ChatToolCallItem} from './ChatToolCalls.types';
export type {ChatSystemMessageVariant} from './ChatSystemMessage.types';
export type {ChatMessageBubbleVariant} from './ChatMessageBubble.types';
export type {
  ChatComposerToken,
  ChatComposerTokenBadge,
  ChatComposerTokenCustom,
} from './chatComposerToken';

/** 官方 `Chat.doc.mjs` 的 14 个公开组件名（隐藏 ChatPastedTextToken）。 */
export const CHAT_PUBLIC_COMPONENTS = [
  'ChatMessageList',
  'ChatMessage',
  'ChatMessageBubble',
  'ChatMessageMetadata',
  'ChatSystemMessage',
  'ChatComposer',
  'ChatComposerInput',
  'ChatComposerDrawer',
  'ChatSendButton',
  'ChatToolCalls',
  'ChatTokenizedText',
  'ChatComposerTokenElement',
  'ChatLayout',
  'ChatLayoutScrollButton',
] as const;

export type ChatPublicComponentName = (typeof CHAT_PUBLIC_COMPONENTS)[number];
