// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Kbd/Kbd.tsx

/**
 * @file Kbd.types.ts
 * @output KbdProps
 * @position Kbd 的类型入口。
 */

import type {CSSProperties} from 'vue';
import type {BaseProps} from '../../BaseProps';
import type {VueRef} from '../../composables/useMergedRefs';
import type {XStyle} from '../../utils';

/** Kbd props（官方 KbdProps；无 children——Kbd 不读插槽）。 */
export interface KbdProps extends /* @vue-ignore */ BaseProps<HTMLSpanElement> {
  /** Receives the native shortcut wrapper. */
  elementRef?: VueRef<HTMLSpanElement>;

  /**
   * Keyboard shortcut string. Use "+" to separate keys.
   * Special keys: mod, ctrl, alt and shift (Apple symbols on Apple platforms,
   * short text such as "Ctrl" elsewhere and before hydration), meta (⌘ on
   * Apple platforms, "Win" text elsewhere and before hydration), enter,
   * backspace, escape, tab, up, down, left, and right.
   * Aliases: "esc" for "escape" and "return" for "enter".
   * Use "plus" to render a literal "+" key (e.g. "shift+plus").
   */
  keys: string;

  /** 普通 CSS 属性对象/数组，合并进根元素内联样式。 */
  xstyle?: XStyle;

  /** 迁移别名：React 的 className → Vue 的 class。 */
  className?: string;

  /** 根元素内联样式。 */
  style?: CSSProperties;
}
