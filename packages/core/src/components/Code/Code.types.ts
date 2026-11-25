// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Code/Code.tsx

/**
 * @file Code.types.ts
 * @output CodeProps / CodeColor / CodeSize
 * @position Code 的类型入口。
 */

import type {CSSProperties} from 'vue';
import type {XStyle} from '../../utils';

/** Text color for {@link Code}，镜像 Text 的 primary/secondary/inherit 子集。 */
export type CodeColor = 'primary' | 'secondary' | 'inherit';

/** Font size for {@link Code}。'inherit' 采用周围文本的字号与行高。 */
export type CodeSize = 'inherit';

/** Code props（官方 CodeProps，去 children → 默认插槽）。 */
export interface CodeProps {
  /** 文本颜色。@default 'primary' */
  color?: CodeColor;
  /** 字号：'inherit' 采用周围文本的字号与行高。 */
  size?: CodeSize;
  /** 普通 CSS 属性对象/数组，合并进根元素内联样式。 */
  xstyle?: XStyle;
  /** 迁移别名：React 的 className → Vue 的 class。 */
  className?: string;
  /** 根元素内联样式。 */
  style?: CSSProperties;
}
