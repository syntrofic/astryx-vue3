// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Token/Token.tsx（TokenProps）

/** @file Token.types.ts */
import type {VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

export type TokenSize = 'sm' | 'md' | 'lg';

export type TokenColor = keyof TokenColorMap;

/** 官方 module augmentation 入口（主题扩展自定义颜色）。 */
export interface TokenColorMap {
  default: true;
  red: true;
  orange: true;
  yellow: true;
  green: true;
  teal: true;
  cyan: true;
  blue: true;
  purple: true;
  pink: true;
  gray: true;
}

export interface TokenProps {
  /** token 文本标签。 */
  label: string;
  /** 尺寸。@default 'md' */
  size?: TokenSize;
  /** 颜色。@default 'default' */
  color?: TokenColor;
  /** label 前的图标。 */
  icon?: VNodeChild;
  /** 是否禁用。@default false */
  isDisabled?: boolean;
  /** 点击移除（提供时渲染 remove 按钮）。 */
  onRemove?: (event: MouseEvent) => void;
  /** 点击回调（提供时渲染隐形 button）。 */
  onClick?: (event: MouseEvent) => void;
  /** 链接地址（渲染为 `<a>`）。 */
  href?: string;
  /** 无障碍描述（aria-description）。 */
  description?: string;
  /** label 之后的内容（remove 按钮之前）。 */
  endContent?: VNodeChild;
  /** 是否视觉隐藏 label（仍对屏幕阅读器可见）。@default false */
  isLabelHidden?: boolean;
  /** 自定义内联样式。 */
  xstyle?: XStyle;
  /** Additional CSS class on the token root. */
  className?: string;
}
