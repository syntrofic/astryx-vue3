// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Avatar/Avatar.tsx（类型部分）

/**
 * @file Avatar.types.ts
 * @output AvatarProps / AvatarSize / AvatarShape / resolveSize
 * @position Avatar 组件公共类型与尺寸解析，与官方 `.d.ts` 逐条对齐。
 */

import type {Component, VNodeChild} from 'vue';
import type {BaseProps} from '../../BaseProps';
import type {VueRef} from '../../composables/useMergedRefs';
import type {XStyle} from '../../utils';
import type {LinkComponentType} from '../Link';

/**
 * 命名的尺寸档位。
 *
 * Avatar 沿用 Icon 的缩写刻度（`xsm`/`sm`/`md`/`lg`/`xl`），但数值更大：
 * 头像与媒体对齐而不是与字形对齐。
 */
type AvatarNamedSize = 'xsm' | 'sm' | 'md' | 'lg' | 'xl';

/** 数值尺寸（像素）。 */
type AvatarNumericSize =
  | 16
  | 20
  | 24
  | 28
  | 32
  | 36
  | 40
  | 48
  | 60
  | 64
  | 72
  | 96
  | 128
  | 144
  | 180;

/**
 * Avatar 尺寸：命名档位或具体像素值。
 *
 * 在 `AvatarGroup` 内组的 `size` 优先（组统一成员尺寸）。
 */
export type AvatarSize = AvatarNamedSize | AvatarNumericSize;

/** Avatar 形状档位。 */
export type AvatarShape = 'circle' | 'rounded' | 'square';

/** 把命名尺寸解析为数值像素（官方 `resolveSize`）。 */
export function resolveSize(size: AvatarSize): number {
  if (typeof size === 'number') {
    return size;
  }
  switch (size) {
    case 'xsm':
      return 20;
    case 'sm':
      return 24;
    case 'md':
      return 36;
    case 'lg':
      return 48;
    case 'xl':
      return 128;
  }
}

/**
 * 官方 `AvatarProps` 的 Vue 映射。
 *
 * - `children` 不存在；`status`（ReactNode）→ **`#status` 具名插槽**。
 * - `ref` 转发 → 模板 ref + `defineExpose({el})`。
 * - 其余 `BaseProps`（`className`/`style`/`id`/`aria-*`/`data-*`/原生事件）
 *   走 Vue attrs 透传（ADR-5）。
 */
export type AvatarContent = VNodeChild | Component;

export interface AvatarProps extends /* @vue-ignore */ Omit<BaseProps<HTMLDivElement>, 'onClick'> {
  /** Receives the rendered div, button, or link element. */
  elementRef?: VueRef<HTMLElement>;
  status?: AvatarContent;
  className?: string;
  'data-testid'?: string;
  /**
   * 悬停/聚焦时显示的 tooltip，同时作为无障碍提示来源：
   * - 省略 / `true`：显示 `name`
   * - 字符串：显示该文本
   * - `false`：不显示 tooltip
   *
   * 官方：Avatar 自己拥有 tooltip，不会在被外层 Tooltip/HoverCard 包裹时自动关闭；
   * 自备浮层时请传 `tooltip={false}`。`true`/省略且 `name` 为空白时不显示。
   * @default true
   */
  tooltip?: string | boolean;

  /**
   * 用户姓名。用于：
   * - 没有图片时生成首字母
   * - 未提供 `alt` 时作为可访问名
   */
  name?: string;

  /**
   * 悬停时显示在 tooltip 上、并作为屏幕阅读器可访问名的替代文本。
   * 未提供时回退到 `name`。
   */
  alt?: string;

  /**
   * 头像尺寸：命名档位（`xsm` 20px / `sm` 24px / `md` 36px / `lg` 48px /
   * `xl` 128px）或具体像素值。在 `AvatarGroup` 内组的 `size` 优先。
   * @default 'md'
   */
  size?: AvatarSize;

  /**
   * 形状档位。
   * - `circle`：正圆（默认）
   * - `rounded`：圆角方形（使用 `--radius-element`）
   * - `square`：直角方形
   * @default 'circle'
   */
  shape?: AvatarShape;

  /** 主图片地址。 */
  src?: string;

  /**
   * 主图加载失败时使用的备用图片地址。备用图再失败则显示姓名首字母。
   */
  fallbackSrc?: string;

  /**
   * 提供后头像渲染为链接（`<a>` 或自定义链接组件），指向 `href`。
   * 与 Button 相同的元素切换规则：`href` → 链接；否则 `onClick` → `<button>`；
   * 都没有 → 静态元素。可交互头像需要 `alt`/`name` 提供有意义的可访问名。
   */
  href?: string;

  /** `href` 存在时使用的自定义链接组件（覆盖 LinkProvider 默认值）。 */
  as?: LinkComponentType;

  /** 链接的 `target` 属性（仅 `href` 存在时生效）。 */
  target?: string;

  /** 链接的 `rel` 属性（仅 `href` 存在时生效）。 */
  rel?: string;

  /**
   * 点击处理器。未提供 `href` 时头像渲染为可聚焦的 `<button type="button">`；
   * 可交互头像需要 `alt`/`name` 提供有意义的可访问名。
   */
  onClick?: (event: MouseEvent) => void;

  /**
   * 布局自定义样式（外边距、定位、尺寸）。官方是 StyleXStyles；Vue 版接受
   * 普通 CSS 属性对象或数组，合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}
