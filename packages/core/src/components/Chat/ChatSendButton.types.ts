// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatSendButton.tsx（类型部分）

/**
 * @file ChatSendButton.types.ts
 * @output ChatSendButtonProps
 * @position ChatSendButton 公共类型；与官方 .d.ts 对齐。
 */

import type {ChatContent, XStyle} from './chatTypes';

export interface ChatSendButtonProps {
  /** Whether the stop button is shown instead of the send button. @default false */
  isStopShown?: boolean;
  /** Whether the send button is disabled. Defaults to `!canSend` from context. */
  isDisabled?: boolean;
  /** Called when the user clicks the send button. Defaults to context onSubmit. */
  onSend?: () => void;
  /** Called when the user clicks the stop button. */
  onStop?: () => void;
  /** Icon for the send state. Resolves from icon registry by default. */
  sendIcon?: ChatContent;
  /** Icon for the stop state. Resolves from icon registry by default. */
  stopIcon?: ChatContent;
  /** Button size. @default 'md' */
  size?: 'sm' | 'md';
  /** 普通 CSS 属性对象 / 数组。 */
  xstyle?: XStyle;
  /** 迁移别名：React className → Vue class。 */
  className?: string;
  /** React 的 style prop（迁移兼容）。 */
  style?: Record<string, string | number>;
  /** 原生 click（官方 BaseProps）。 */
  onClick?: (event: MouseEvent) => void;
}
