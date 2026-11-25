// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatLayout.tsx（类型部分）

/**
 * @file ChatLayout.types.ts
 * @output ChatLayoutProps / ChatDensity
 * @position ChatLayout 公共类型；与官方 .d.ts 对齐。
 */

import type {Ref} from 'vue';
import type {ChatContent, XStyle} from './chatTypes';

export type ChatLayoutDensity = 'compact' | 'balanced' | 'spacious';

export interface ChatLayoutProps {
  /** Message content — typically ChatMessageList. Default slot. */
  // children → 默认插槽
  /**
   * Composer element — fixed to the bottom with a frosted glass dock.
   * Typically ChatComposer.
   */
  composer?: ChatContent;
  /** Content shown when children is empty. */
  emptyState?: ChatContent;
  /**
   * Scroll-to-bottom button rendered above the composer.
   * Defaults to ChatLayoutScrollButton. Pass `null` to hide.
   */
  scrollButton?: ChatContent | null;
  /** External scroll container ref. When omitted, the layout root scrolls. */
  scrollRef?: Ref<HTMLElement | null>;
  /**
   * Layout density. Controls spacing, max-width, and blur layer sizing.
   * @default 'balanced'
   */
  density?: ChatLayoutDensity;
  /** 普通 CSS 属性对象 / 数组。 */
  xstyle?: XStyle;
  /** 迁移别名：React className → Vue class。 */
  className?: string;
  /** React 的 style prop（迁移兼容）。 */
  style?: Record<string, string | number>;
}
