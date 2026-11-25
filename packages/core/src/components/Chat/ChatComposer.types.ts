// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatComposer.tsx（类型部分）

/**
 * @file ChatComposer.types.ts
 * @output ChatComposerProps / ChatComposerStatus / ChatComposerDensity /
 *   ChatComposerInputControl 类型（与官方 .d.ts 对齐）
 * @position ChatComposer 公共类型。
 */

import type {ChatContent, XStyle} from './chatTypes';

export type ChatComposerStatus = {
  type: 'error' | 'warning';
  message?: string;
};

export type ChatComposerDensity = 'compact' | 'balanced' | 'spacious';

export interface ChatComposerProps {
  /** Called when the user submits the message */
  onSubmit: (value: string) => void;
  /** Called when the user clicks the stop button */
  onStop?: () => void;
  /** Whether the stop button is shown instead of the send button. @default false */
  isStopShown?: boolean;
  /** Controlled value of the input */
  value?: string;
  /** Called when the input value changes */
  onChange?: (value: string) => void;
  /** Placeholder text for the input */
  placeholder?: string;
  /** Whether the composer is disabled */
  isDisabled?: boolean;
  /** Density variant */
  density?: ChatComposerDensity;
  /**
   * Resting elevation of the composer body.
   * @default 'low'
   */
  elevation?: 'none' | 'low';

  // --- Slot props ---
  /** Collapsible drawer rendered above the input. */
  drawer?: ChatContent;
  /** Actions rendered on the left side of the header. */
  headerActions?: ChatContent;
  /** Contextual info rendered on the right side of the header. */
  headerContext?: ChatContent;
  /** Custom input element — replaces the default textarea. */
  input?: ChatContent;
  /** Actions rendered on the left side of the footer. */
  footerActions?: ChatContent;
  /** Actions rendered to the left of the send button. */
  sendActions?: ChatContent;
  /** Custom send button — replaces the default. */
  sendButton?: ChatContent;
  /** Status message rendered below (or above) the composer body. */
  status?: ChatComposerStatus;
  /** Where to render the status. @default 'bottom' */
  statusPosition?: 'top' | 'bottom';
  /** 普通 CSS 属性对象 / 数组（官方合并到 body 元素上）。 */
  xstyle?: XStyle;
  /** 迁移别名：React className → Vue class（合并到根元素）。 */
  className?: string;
  /** React 的 style prop（迁移兼容，合并到根元素）。 */
  style?: Record<string, string | number>;
}
