// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Spinner/Spinner.tsx（766 行）+ index.ts（类型部分）

/**
 * @file Spinner.types.ts
 * @output SpinnerSize / SpinnerShade / SpinnerProps
 * @position Spinner 组件公共类型，与官方 .d.ts 逐条对齐。
 */

import type {VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

/** 官方 `SIZES` 的键：sm / md / lg / xl。 */
export type SpinnerSize = 'sm' | 'md' | 'lg' | 'xl';

/** 颜色色调（官方 `SpinnerShade`）。 */
export type SpinnerShade = 'default' | 'onMedia' | 'subtle' | 'inherit';

/**
 * 官方 `SpinnerProps` 的 Vue 映射。
 *
 * 官方 `BaseProps<HTMLSpanElement>` 的 `className` / `style` / `aria-*` / `data-*` /
 * 原生事件走 Vue attrs 透传（ADR-5）；`label` 的富内容用 `label` 命名插槽
 * （字符串/数字仍走 prop，与官方一致）。
 */
export interface SpinnerProps {
  'data-testid'?: string;
  className?: string;

  /**
   * 尺寸。直径是环本身；渲染盒在两侧各加一个描边宽度
   * （xl 为 28px 环 / 36px 盒）。主题可通过 `--spinner-diameter` 重定义每个尺寸。
   * - `'sm'`：10px 直径
   * - `'md'`：14px 直径
   * - `'lg'`：18px 直径
   * - `'xl'`：28px 直径
   *
   * @default 'md'
   */
  size?: SpinnerSize;

  /**
   * 颜色色调。
   * - `'default'`：浅色背景上的强调色
   * - `'onMedia'`：深色/强调背景上的白色
   * - `'subtle'`：次要文字色，更低调（列表内联使用）
   * - `'inherit'`：继承父级 `currentColor`（轨道半透明），用于按钮等有色彩元素
   *
   * @default 'default'
   */
  shade?: SpinnerShade;

  /**
   * 环下方的可见内容（字符串）。字符串标签通过 `aria-labelledby` 命名
   * progressbar（避免与 `aria-label` 重复播报）；富内容用 `label` 命名插槽。
   */
  label?: VNodeChild;

  /**
   * 屏幕阅读器可访问名。默认取字符串 `label`，否则为本地化的 "Loading"。
   * 官方 prop 名为 `aria-label`；Vue 按惯例声明为 `ariaLabel`，模板里
   * `aria-label="…"` 会自动匹配（输出属性仍是 `aria-label`）。
   */
  ariaLabel?: string;

  /**
   * 布局自定义样式（外边距、定位、尺寸）。官方是 StyleXStyles；Vue 版接受
   * 普通 CSS 属性对象或数组，合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}
