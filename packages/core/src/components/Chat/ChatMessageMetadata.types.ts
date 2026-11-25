// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatMessageMetadata.tsx（类型部分）

/**
 * @file ChatMessageMetadata.types.ts
 * @output ChatMessageMetadataProps / ChatMessageStatus
 * @position ChatMessageMetadata 公共类型；与官方 .d.ts 对齐。
 */

import type {ChatContent, XStyle} from './chatTypes';

export type ChatMessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'error';

export interface ChatMessageMetadataProps {
  /** Timestamp content — ReactNode (e.g. Timestamp) or string. */
  timestamp?: ChatContent;
  /** Footer content — model info, ratings, reactions. */
  footer?: ChatContent;
  /** Message delivery status. */
  status?: ChatMessageStatus;
  /** 普通 CSS 属性对象 / 数组。 */
  xstyle?: XStyle;
  /** 迁移别名：React className → Vue class。 */
  className?: string;
  /** React 的 style prop（迁移兼容）。 */
  style?: Record<string, string | number>;
}
