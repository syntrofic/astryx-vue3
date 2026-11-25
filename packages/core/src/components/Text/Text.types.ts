// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/theme/types.ts + src/Text/Text.tsx + src/Text/index.ts

/**
 * @file Text.types.ts
 * @output Text / Heading 共享的排版类型 + TextProps
 * @position 文本组件组的类型唯一来源。官方把这些类型放在 theme/types.ts（Tier 0），
 *   当前共享 theme 包尚未移植，因此按任务约定由文本组件组（Text）持有并在
 *   `Text/index.ts` 重新导出；Tier 0 就位后应逐字迁移到 `theme/types.ts`。
 */

import type {CSSProperties} from 'vue';
import type {XStyle} from '../../utils';

/** LayerPlacement：Tooltip / Layer 的放置方位（官方 `../Layer`）。 */
export type LayerPlacement = 'above' | 'below' | 'start' | 'end';

/** 内置语义文本类型（官方 BuiltinTextType）。 */
export type BuiltinTextType =
  | 'body'
  | 'large'
  | 'label'
  | 'supporting'
  | 'code'
  | 'display-1'
  | 'display-2'
  | 'display-3'
  | 'inherit';

/**
 * 扩展点：主题通过 module augmentation 增加自定义文本类型。
 * 官方 `CustomTextTypes` 在 theme/types.ts。
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface CustomTextTypes {}

/** 语义文本类型（官方 TextType）。 */
export type TextType = BuiltinTextType | (keyof CustomTextTypes & string);

/** 显式字号覆盖（官方 TextSize，映射 --font-size-* 令牌）。 */
export type TextSize =
  | '4xs'
  | '3xs'
  | '2xs'
  | 'xsm'
  | 'sm'
  | 'base'
  | 'lg'
  | 'xl'
  | '2xl'
  | '3xl'
  | '4xl';

/** 文本颜色扩展点（官方 TextColorMap，见 Text/index.ts）。 */
export interface TextColorMap {
  primary: true;
  secondary: true;
  disabled: true;
  placeholder: true;
  accent: true;
  inherit: true;
}

/** 内置文本颜色（官方 BuiltinTextColor）。 */
export type BuiltinTextColor = 'primary' | 'secondary' | 'disabled' | 'placeholder' | 'accent' | 'inherit';

/** 文本颜色（官方 TextColor）。 */
export type TextColor = keyof TextColorMap;

/** 字重（官方 TextWeight）。 */
export type TextWeight = 'normal' | 'medium' | 'semibold' | 'bold';

/** 显示方式（官方 TextDisplay）。 */
export type TextDisplay = 'inline' | 'block';

/** 截断断词策略（官方 WordBreak）。 */
export type WordBreak = 'break-word' | 'break-all';

/** text-wrap 策略（官方 TextWrap）。 */
export type TextWrap = 'wrap' | 'nowrap' | 'balance' | 'pretty';

/** 对齐（官方 TextJustify，逻辑值）。 */
export type TextJustify = 'start' | 'center' | 'end';

/** Text 可渲染的标签（官方 TextProps['as']）。 */
export type TextElement = 'span' | 'p' | 'div' | 'label' | 'h1' | 'h2' | 'h3';

/** 所有组件的公共基础 props（官方 BaseProps 的 Vue 投影）。 */
export interface BaseProps {
  /** 普通 CSS 属性对象（或数组）；合并进根元素内联样式，等价官方 StyleXStyles。 */
  xstyle?: XStyle;
  /** 迁移别名：React 的 className → Vue 的 class。 */
  className?: string;
  /** 根元素内联样式；优先级高于 xstyle（与官方 style 覆盖 stylex 一致）。 */
  style?: CSSProperties;
}

/** Text props（官方 TextProps，去 children → 默认插槽）。 */
export interface TextProps extends BaseProps {
  /**
   * Semantic text type. Determines size, weight, and line-height from theme.
   * @default 'body'
   */
  type?: TextType;
  /** Explicit font size override（覆盖 type 的字号，保留其它 type 属性）。 */
  size?: TextSize;
  /** Text color；默认：'supporting' → 'secondary'，其它 → 'primary'。 */
  color?: TextColor;
  /** Font weight override。 */
  weight?: TextWeight;
  /** Display type（maxLines > 0 或 hasCapsize 时静默改为 'block'）。@default 'inline' */
  display?: TextDisplay;
  /** 截断前最大行数（0 = 不截断）。@default 0 */
  maxLines?: number;
  /** 截断文本的 tooltip 行为：true 默认位置 / false 关闭 / 放置方位。@default true */
  hasTruncateTooltip?: boolean | LayerPlacement;
  /** 截断时的断词策略（单行默认 'break-all'，多行默认 'break-word'）。 */
  wordBreak?: WordBreak;
  /** text-wrap 行为。 */
  textWrap?: TextWrap;
  /** 文本对齐。@default 'start' */
  justify?: TextJustify;
  /** 光学对齐（text-box-trim），强制 block。@default false */
  hasCapsize?: boolean;
  /** 删除线。@default false */
  hasStrikethrough?: boolean;
  /** 等宽数字（tabular-nums）。@default false */
  hasTabularNumbers?: boolean;
  /** 渲染的 HTML 元素。@default 'span' */
  as?: TextElement;
}

/**
 * Allowed CSS properties for Text/Heading xstyle prop.
 * Constrained to layout-only properties to prevent typography escapes.
 */
export type TextXStyleAllowed = {
  // Index signature required for StyleXStyles compatibility
  [key: string]: unknown;

  // Margins
  margin?: unknown;
  marginTop?: unknown;
  marginBottom?: unknown;
  marginStart?: unknown;
  marginEnd?: unknown;
  marginBlock?: unknown;
  marginBlockStart?: unknown;
  marginBlockEnd?: unknown;
  marginInline?: unknown;
  marginInlineStart?: unknown;
  marginInlineEnd?: unknown;

  // Width constraints
  width?: unknown;
  minWidth?: unknown;
  maxWidth?: unknown;

  // Flex child properties
  alignSelf?: unknown;
  flexBasis?: unknown;
  flexGrow?: unknown;
  flexShrink?: unknown;

  // Text layout (non-typography)
  textAlign?: unknown;
  textAlignLast?: unknown;
  verticalAlign?: unknown;
};

/**
 * Prose element types for typography CSS
 */
export type ProseElement =
  | 'p'
  | 'ul'
  | 'ol'
  | 'li'
  | 'liLast'
  | 'blockquote'
  | 'code'
  | 'pre'
  | 'preCode'
  | 'hr'
  | 'strong'
  | 'em'
  | 'a'
  | 'aHover'
  | 'firstChild'
  | 'lastChild';
