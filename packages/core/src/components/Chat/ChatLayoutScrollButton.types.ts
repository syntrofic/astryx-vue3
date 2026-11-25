// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatLayoutScrollButton.tsx（类型部分）

/**
 * @file ChatLayoutScrollButton.types.ts
 * @output ChatLayoutScrollButtonProps
 * @position ChatLayoutScrollButton 公共类型；与官方 .d.ts 对齐。
 */

import type {StyleValue} from 'vue';
import type {BaseProps} from '../../BaseProps';
import type {VueRef} from '../../composables/useMergedRefs';
import type {XStyle} from './chatTypes';

export interface ChatLayoutScrollButtonProps extends /* @vue-ignore */ Omit<BaseProps<HTMLDivElement>, 'onClick'> {
  /** Receives the native outer wrapper. */
  elementRef?: VueRef<HTMLDivElement>;
  /** Whether the button is visible. */
  isVisible: boolean;
  /** Optional label — expands the button (e.g. "New messages"). */
  label?: string;
  /** Click handler. */
  onClick: () => void;
  /** 普通 CSS 属性对象 / 数组。 */
  xstyle?: XStyle;
  /** 迁移别名：React className → Vue class。 */
  className?: string;
  /** React 的 style prop（迁移兼容）。 */
  style?: StyleValue;
}
