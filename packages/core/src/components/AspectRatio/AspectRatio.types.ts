// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/AspectRatio/AspectRatio.tsx（类型部分）

/**
 * @file AspectRatio.types.ts
 * @output AspectRatioProps / AspectRatioShape / AspectRatioFit
 * @position AspectRatio 组件公共类型，与官方 .d.ts 逐条对齐。
 */

import type {BaseProps} from '../../BaseProps';
import type {VueRef} from '../../composables/useMergedRefs';
import type {XStyle} from '../../utils';

/**
 * 比例容器的形状。
 * - `rectangle`：标准矩形（默认）。
 * - `ellipse`：把容器裁剪为椭圆。配合 `ratio`：`ratio={1}` 时为正圆，
 *   非正方形比例时为椭圆。
 */
export type AspectRatioShape = 'rectangle' | 'ellipse';

/**
 * 子元素在比例框内的尺寸与定位方式。
 * - `cover`：子元素填满盒子；媒体按自身比例裁剪（`object-fit: cover`）。
 * - `contain`：子元素填满盒子；媒体完整可见并留边（`object-fit: contain`）。
 * - `center`：子元素保持自然尺寸，在盒子中居中。
 */
export type AspectRatioFit = 'cover' | 'contain' | 'center';

/**
 * 官方 `AspectRatioProps` 的 Vue 映射。
 *
 * 官方 `BaseProps<HTMLDivElement>` 中的 `className` / `style` / `id` / `aria-*` /
 * `data-*` / 原生事件处理器在 Vue 里走 attrs 透传（ADR-5），因此这里只保留
 * 组件自身声明的 props。
 */
export interface AspectRatioProps extends /* @vue-ignore */ BaseProps<HTMLDivElement> {
  /** Receives the native ratio container. */
  elementRef?: VueRef<HTMLDivElement>;
  /** Additional class on the ratio container. */
  className?: string;

  /**
   * 宽高比，以宽/高表示（如 16/9 = 1.777...、4/3 = 1.333...、1 为正方形）。
   *
   * 比值以「CSS 变量 + 类级声明」输出（非内联 `aspect-ratio`），因此可以被
   * `xstyle` 或未分层的（unlayered）消费者 CSS 响应式覆盖（ADR-4）。
   */
  ratio: number;

  /**
   * 容器形状。两种形状都遵循 `ratio`。
   *
   * @default 'rectangle'
   */
  shape?: AspectRatioShape;

  /**
   * 子元素在比例框内的布局方式。
   *
   * `fit` 是结构性的（不参与主题面），官方 `themeProps` 因此不反射它，
   * 只在内层标记元素上输出 `data-astryx-aspect-ratio-override`。
   */
  fit?: AspectRatioFit;

  /**
   * 布局自定义样式（外边距、定位、尺寸）。官方是 StyleXStyles；Vue 版接受
   * 普通 CSS 属性对象或数组，合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}
