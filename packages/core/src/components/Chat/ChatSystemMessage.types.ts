// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatSystemMessage.tsx（类型部分）

/**
 * @file ChatSystemMessage.types.ts
 * @output ChatSystemMessageProps / ChatSystemMessageVariant
 * @position ChatSystemMessage 公共类型；与官方 .d.ts 对齐。
 */

import type {ChatContent, XStyle} from './chatTypes';

export type ChatSystemMessageVariant = 'default' | 'divider';

export interface ChatSystemMessageProps {
  /** children — 系统消息内容，默认插槽。 */
  // children → 默认插槽
  /**
   * Visual variant.
   * @default 'default'
   */
  variant?: ChatSystemMessageVariant;
  /** Optional caller-provided icon content associated with the message. */
  icon?: ChatContent;
  /** 普通 CSS 属性对象 / 数组。 */
  xstyle?: XStyle;
  /** 迁移别名：React className → Vue class。 */
  className?: string;
  /** React 的 style prop（迁移兼容）。 */
  style?: Record<string, string | number>;
}
