// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatMessage.tsx（类型部分）

/**
 * @file ChatMessage.types.ts
 * @output ChatMessageProps
 * @position ChatMessage 公共类型；与官方 .d.ts 对齐。
 *
 * 官方 `children` / `avatar` / `name` / `metadata` 是 ReactNode：
 * - children → 默认插槽；
 * - avatar / name / metadata → 文本/数字走同名 prop（parity fixtures 可用），
 *   任意节点走同名具名插槽（插槽优先）。
 */

import type {ChatContent, XStyle} from './chatTypes';
import type {ChatDensity, ChatMessageSender} from './ChatContext';

export interface ChatMessageProps {
  /** Who sent this message: controls alignment and layout. */
  sender: ChatMessageSender;
  /**
   * Message body — bubbles, tool calls, images, or any free-form content.
   * The default slot.
   */
  // children → 默认插槽
  /** Avatar content rendered beside a non-system message. */
  avatar?: ChatContent;
  /** Sender name rendered above the message body; it labels the message. */
  name?: ChatContent;
  /** Metadata rendered below the message body. */
  metadata?: ChatContent;
  /**
   * Visual density. Inherited from list context if not set.
   * @default 'balanced'
   */
  density?: ChatDensity;
  /** 普通 CSS 属性对象 / 数组，合并进根元素内联样式（主题表面同一元素）。 */
  xstyle?: XStyle;
  /** 迁移别名：React className → Vue class。 */
  className?: string;
  /** React 的 style prop（Vue 里也走 attrs，此字段为迁移兼容）。 */
  style?: Record<string, string | number>;
}
