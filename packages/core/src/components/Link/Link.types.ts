// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Link/Link.tsx + src/Link/types.ts

/**
 * @file Link.types.ts
 * @output LinkProps / LinkComponentType
 * @position Link 家族类型入口（官方 LinkProps 在 Link.tsx、LinkComponentType 在 types.ts）。
 */

import type {Component, CSSProperties} from 'vue';
import type {XStyle} from '../../utils';
import type {
  TextColor,
  TextDisplay,
  TextSize,
  TextType,
  TextWeight,
} from '../Text/Text.types';

/**
 * A component that can be used as a link.
 * Accepts at minimum: href, className, style, children.
 * Vue 里 ElementType 等价物是 string（如 'a'）或组件对象。
 */
export type LinkComponentType = string | Component;

/** Link props（官方 LinkProps，去 children → 默认插槽）。 */
export interface LinkProps {
  /** 自定义渲染组件（覆盖 LinkProvider 的默认值；仅 href 存在时使用）。 */
  as?: LinkComponentType;

  /** 无障碍标签（aria-label）。仅在 children 非自描述（如纯图标链接）时使用。 */
  label?: string;

  /** 链接目标 URL；undefined 时渲染为 <button>（语义正确且可访问）。 */
  href?: string;

  /** 是否始终显示下划线（false 时仅 hover 显示）。@default false */
  hasUnderline?: boolean;

  /**
   * 是否禁用。禁用链接不能导航、不执行 onClick，但保留 Tab 焦点并被读作 disabled。
   * @default false
   */
  isDisabled?: boolean;

  /** 是否在新标签页打开（target=_blank + 安全 rel + 外链图标）。@default false */
  isExternalLink?: boolean;

  /** 外链新标签页文案（屏幕阅读器）。 @default t('@astryx.link.newTab') = '(opens in new tab)' */
  newTabLabel?: string;

  /** 链接文档打开位置（isExternalLink 时覆盖为 _blank）。 */
  target?: string;

  /** 链接关系（target=_blank 时自动合并 noopener noreferrer）。 */
  rel?: string;

  /** 触发下载；字符串为建议文件名。 */
  download?: string | boolean;

  /** Referrer policy。 */
  referrerPolicy?: ReferrerPolicy;

  /** 点击处理（href 存在时先于导航，否则为主操作）。 */
  onClick?: (event: MouseEvent) => void;

  /** 悬停 tooltip 文本。 */
  tooltip?: string;

  /** 是否独立链接（非行内文本），应用基准字号。@default false */
  isStandalone?: boolean;

  /** 转发给 Text 的语义文本类型。@default 'body' */
  type?: TextType;

  /** 显式字号覆盖（转发给 Text）。 */
  size?: TextSize;

  /** 字重（转发给 Text）。 */
  weight?: TextWeight;

  /** 文本颜色（转发给 Text）。@default 'accent' */
  color?: TextColor;

  /** Text 的 display。@default 'inline' */
  display?: TextDisplay;

  /** 截断前最大行数（转发给 Text）。@default 0 */
  maxLines?: number;

  /** 键盘事件处理（禁用交互组合需要读取它，因此显式声明）。 */
  onKeyDown?: (event: KeyboardEvent) => void;

  /** 普通 CSS 属性对象/数组，合并进根元素内联样式。 */
  xstyle?: XStyle;

  /** 迁移别名：React 的 className → Vue 的 class。 */
  className?: string;

  /** 根元素内联样式。 */
  style?: CSSProperties;
}

/** LinkProvider props（官方 LinkProviderProps）。 */
export interface LinkProviderProps {
  /** 子树中所有链接元素使用的组件（Link 的 as 优先于它）。 */
  component: LinkComponentType;
}
