// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Heading/Heading.tsx + src/Heading/index.ts

/**
 * @file Heading.types.ts
 * @output HeadingProps / HeadingLevel / HeadingType / HeadingTypeMap
 * @position Heading 的类型入口；共享排版类型来自 Text（官方来自 theme/types.ts）。
 */

import type {CSSProperties} from 'vue';
import type {XStyle} from '../../utils';
import type {
  TextColor,
  TextDisplay,
  TextJustify,
  TextWeight,
  TextWrap,
  WordBreak,
} from '../Text/Text.types';

/** 扩展点：主题通过 module augmentation 增加自定义视觉类型。 */
export interface HeadingTypeMap {
  'display-1': true;
  'display-2': true;
  'display-3': true;
}

/** Heading level（1-6）：决定语义标签与（无 type 时的）视觉样式。 */
export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** Heading 的视觉类型（官方 HeadingType）。 */
export type HeadingType = keyof HeadingTypeMap;

/** Heading props（官方 HeadingProps，去 children → 默认插槽）。 */
export interface HeadingProps {
  /** Heading level（1-6），决定 h1–h6 标签。 */
  level: HeadingLevel;

  /**
   * Display type 变体：用 display 级字号覆盖 level 的视觉样式（level 仍决定标签）。
   */
  type?: HeadingType;

  /** 显式字重覆盖（优先于 type/level 默认值）。 */
  weight?: TextWeight;

  /**
   * 无障碍层级覆盖：与 level 不同时输出 aria-level，令文档大纲与视觉层级分离。
   */
  accessibilityLevel?: HeadingLevel;

  /** 文本颜色。@default 'primary' */
  color?: TextColor;

  /** 显示方式（maxLines > 0 或 hasCapsize 时静默改为 'block'）。@default 'block' */
  display?: TextDisplay;

  /** 截断前最大行数（0 = 不截断）。@default 0 */
  maxLines?: number;

  /** 截断文本的 tooltip 行为。@default true */
  hasTruncateTooltip?: boolean | 'above' | 'below' | 'start' | 'end';

  /** 截断时的断词策略。 */
  wordBreak?: WordBreak;

  /** text-wrap 行为。 */
  textWrap?: TextWrap;

  /** 文本对齐。@default 'start' */
  justify?: TextJustify;

  /** 光学对齐（text-box-trim），强制 block。@default false */
  hasCapsize?: boolean;

  /** 删除线。@default false */
  hasStrikethrough?: boolean;

  /** 普通 CSS 属性对象/数组，合并进根元素内联样式。 */
  xstyle?: XStyle;

  /** 迁移别名：React 的 className → Vue 的 class。 */
  className?: string;

  /** 根元素内联样式。 */
  style?: CSSProperties;
}
