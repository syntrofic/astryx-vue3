// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatToolCalls.tsx（类型部分）

/**
 * @file ChatToolCalls.types.ts
 * @output ChatToolCallsProps / ChatToolCallItem / ChatToolCallStatus
 * @position ChatToolCalls 公共类型；与官方 .d.ts 对齐。
 */

import type {ChatContent, XStyle} from './chatTypes';

export type ChatToolCallStatus = 'pending' | 'running' | 'complete' | 'error';

export interface ChatToolCallItem {
  /** Tool/function name. */
  name: string;
  /** Current execution status. @default 'complete' */
  status?: ChatToolCallStatus;
  /** The target of the action. */
  target?: string;
  /** Duration string (e.g. "1.2s", "340ms"). Shown when complete. */
  duration?: string;
  /** Sandbox/node name. Shown as a pill badge. */
  node?: string;
  /** Lines/characters added. Rendered in green. */
  additions?: number;
  /** Lines/characters removed. Rendered in red. */
  deletions?: number;
  /** Additional info rendered after the label. */
  stats?: ChatContent;
  /** Error message when status is 'error'. */
  errorMessage?: string;
  /** Unique key for list rendering. */
  key?: string;
  /** Arbitrary caller data retained with the call item. */
  data?: unknown;
  /** Inline detail content shown when the row is expanded. */
  resultDetail?: ChatContent;
}

export interface ChatToolCallsProps {
  /** Array of tool call data. */
  calls: ChatToolCallItem[];
  /** Custom summary label shown for an expanded group. */
  label?: string;
  /** Whether the group is expanded. Uncontrolled by default. */
  isExpanded?: boolean;
  /** Default expanded state when uncontrolled. @default false */
  defaultIsExpanded?: boolean;
  /** Callback when expanded state changes. */
  onExpandedChange?: (isExpanded: boolean) => void;
  /** 普通 CSS 属性对象 / 数组。 */
  xstyle?: XStyle;
  /** 迁移别名：React className → Vue class。 */
  className?: string;
  /** React 的 style prop（迁移兼容）。 */
  style?: Record<string, string | number>;
}
