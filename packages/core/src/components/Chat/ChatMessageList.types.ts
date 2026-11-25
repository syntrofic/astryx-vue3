// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatMessageList.tsx（类型部分）

/**
 * @file ChatMessageList.types.ts
 * @output ChatMessageListProps
 * @position ChatMessageList 公共类型；与官方 .d.ts 对齐。
 */

import type {SpacingStep} from '../../utils';
import type {ChatDensity} from './ChatContext';
import type {ChatContent, XStyle} from './chatTypes';

export interface ChatMessageListProps {
  /** children — 消息元素（通常 ChatMessage），默认插槽。 */
  // children → 默认插槽
  /** Custom content when the list has no messages. */
  emptyState?: ChatContent;
  /** Async action when the user scrolls to the top. */
  scrollToTopAction?: () => Promise<void>;
  /**
   * Visual density — flows to child messages via context.
   * @default 'balanced'
   */
  density?: ChatDensity;
  /** Gap between top-level message rows, using the spacing scale. */
  gap?: SpacingStep;
  /**
   * Vertical alignment of messages when the list is shorter than its container.
   * @default 'bottom'
   */
  align?: 'top' | 'bottom';
  /**
   * Whether an assistant message is actively streaming into the list.
   * @default false
   */
  isStreaming?: boolean;
  /** 普通 CSS 属性对象 / 数组。 */
  xstyle?: XStyle;
  /** 迁移别名：React className → Vue class。 */
  className?: string;
  /** React 的 style prop（迁移兼容）。 */
  style?: Record<string, string | number>;
}
