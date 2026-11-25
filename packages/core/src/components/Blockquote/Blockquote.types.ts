// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Blockquote/Blockquote.tsx

/**
 * @file Blockquote.types.ts
 * @output BlockquoteProps
 * @position Blockquote 的类型入口。
 */

import type {CSSProperties, VNodeChild} from 'vue';
import type {BaseProps} from '../../BaseProps';
import type {VueRef} from '../../composables/useMergedRefs';
import type {XStyle} from '../../utils';

export interface BlockquoteProps extends /* @vue-ignore */ BaseProps<HTMLQuoteElement> {
  /** Receives the native blockquote. */
  elementRef?: VueRef<HTMLQuoteElement>;
  /** Quoted content. The default slot takes precedence. */
  children?: VNodeChild;
  /**
   * 引用的可选出处，渲染在引用内容之后的 <cite> 元素里。
   * The cite slot can provide additional attribution content.
   */
  cite?: VNodeChild;

  /** 普通 CSS 属性对象/数组，合并进根元素内联样式。 */
  xstyle?: XStyle;

  /** 迁移别名：React 的 className → Vue 的 class。 */
  className?: string;

  /** 根元素内联样式。 */
  style?: CSSProperties;
}
