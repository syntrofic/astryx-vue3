// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatMessageBubble.tsx（类型部分）

/**
 * @file ChatMessageBubble.types.ts
 * @output ChatMessageBubbleProps / ChatMessageBubbleVariant
 * @position ChatMessageBubble 公共类型；与官方 .d.ts 对齐。
 *
 * `children` → 默认插槽；`name` / `metadata` 文本/数字走 prop，任意节点走
 * 同名具名插槽。`width` 是动态值：官方 StyleX 动态类 + CSS 变量，Vue 同形态。
 */

import type {SizeValue} from '../../utils';
import type {ChatContent, XStyle} from './chatTypes';

export type ChatMessageBubbleVariant = 'filled' | 'ghost';

export interface ChatMessageBubbleProps {
  /** Bubble content — text, Markdown, or any ReactNode. Default slot. */
  // children → 默认插槽
  /**
   * Visual variant.
   * @default 'filled'
   */
  variant?: ChatMessageBubbleVariant;
  /** Sender name rendered above the bubble, aligned with bubble text padding. */
  name?: ChatContent;
  /** Metadata content rendered below the bubble, aligned with bubble text padding. */
  metadata?: ChatContent;
  /**
   * Position within a multi-bubble group.
   * @default undefined
   */
  group?: 'first' | 'middle' | 'last';
  /**
   * Width of the bubble. Numbers are px; strings used as-is.
   * Replaces the default `max(80%, 280px)` cap when set.
   */
  width?: SizeValue;
  /** 普通 CSS 属性对象 / 数组，合并进气泡元素内联样式。 */
  xstyle?: XStyle;
  /** 迁移别名：React className → Vue class。 */
  className?: string;
  /** React 的 style prop（迁移兼容）。 */
  style?: Record<string, string | number>;
}
