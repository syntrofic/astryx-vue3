// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Grid/Grid.tsx、GridSpan.tsx（类型部分）

/**
 * @file Grid.types.ts
 * @output GridProps / GridColumns / GridAlignment / GridSpanProps
 * @position Grid 目录（Grid + GridSpan）公共类型，与官方 .d.ts 逐条对齐。
 *
 * 官方 `BaseProps<HTMLDivElement>` 上的 `style` / `id` / `aria-*` /
 * `role` / `data-*` / 原生事件处理在 Vue 里走 attrs 透传（ADR-5），`ref` 由模板 ref +
 * `defineExpose({el})` 承接；因此这里只保留组件自身声明的 props。
 */

import type {SizeValue, SpacingStep, XStyle} from '../../utils';

/**
 * Grid 在 `align-items` / `justify-items` 上接受的对齐值。
 */
export type GridAlignment = 'start' | 'center' | 'end' | 'stretch';

/**
 * Grid 的列配置。
 *
 * - `number`：在每个宽度下都恰好 N 条 `1fr` 轨道，永不重排（手机上 `columns={4}`
 *   就是 4 条窄轨道）。子元素的最小内容可能把轨道撑得比等分更宽。
 * - `object`：按「子元素最小宽度」响应式的列：
 *   - `minWidth` — 每条轨道的最小宽度（px）；容器窄于 `minWidth` 时，单条轨道收缩到容器宽；
 *   - `repeat` — `'fill'`（默认）保留空轨道以保持宽度一致；`'fit'` 折叠空轨道，让元素拉伸填充；
 *   - `max` — 列数上限，网格仍拉伸到父级 100%，实际存在的列总是填满整行（移动端折叠成
 *     单列时也铺满宽度，右侧不留死区）。
 */
export type GridColumns =
  | number
  | {
      minWidth: number;
      max?: number;
      repeat?: 'fill' | 'fit';
    };

/**
 * 官方 `GridProps` 的 Vue 映射。
 */
export interface GridProps {
  /** Additional class name on the grid root. */
  className?: string;

  /**
   * 列配置。
   * - `number`：恰好 N 条 `1fr` 轨道（每个宽度都如此，不重排）
   * - `{minWidth, max?, repeat?}`：带 px 下限与可选列数上限的响应式列
   * @see GridColumns
   */
  columns?: GridColumns;

  /**
   * 网格容器宽度。数字按 px 处理，字符串原样使用（如 `'100%'`）。
   *
   * 官方以**内联样式**输出（非 CSS 变量），且放在调用方 `style` 之后
   * （`{...style, ...inlineStyle}`，即 sizing 覆盖调用方同值）。
   */
  width?: SizeValue;

  /** 网格容器高度。数字按 px 处理，字符串原样使用。 */
  height?: SizeValue;

  /** 网格容器最大宽度。数字按 px 处理，字符串原样使用。 */
  maxWidth?: SizeValue;

  /** 网格容器最小高度。数字按 px 处理，字符串原样使用。 */
  minHeight?: SizeValue;

  /** 项目间距（行 + 列）。spacing 刻度：0、0.5、1、1.5、2、3、4、5、6、8、10。 */
  gap?: SpacingStep;

  /** 行间距（覆盖 `gap` 的行轴）。spacing 刻度。 */
  rowGap?: SpacingStep;

  /** 列间距（覆盖 `gap` 的列轴）。spacing 刻度。 */
  columnGap?: SpacingStep;

  /**
   * 隐式行轨道高度（px），映射到 `grid-auto-rows`。
   * 与 `GridSpan rows={N}` 搭配可做 masonry 风格布局。
   */
  rowHeight?: number;

  /**
   * 项目的垂直对齐（align-items）。
   * 不设置时保持浏览器默认 `normal`（无自然尺寸/宽高比的项目会拉伸）。
   */
  align?: GridAlignment;

  /**
   * 项目的水平对齐（justify-items）。
   * 不设置时保持浏览器默认 `normal`。
   */
  justify?: GridAlignment;

  /**
   * 布局自定义样式（外边距、定位、尺寸）。官方是 StyleXStyles；Vue 版接受
   * 普通 CSS 属性对象或数组，合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}

/**
 * 官方 `GridSpanProps` 的 Vue 映射。
 */
export interface GridSpanProps {
  /** Additional class name on the span root. */
  className?: string;

  /**
   * 跨越的列数；`'full'` 表示跨越所有显式列。
   * - 数字：`grid-column: span N`
   * - `'full'`：`grid-column: 1 / -1`
   */
  columns?: number | 'full';

  /** 跨越的行数（`grid-row: span N`）。 */
  rows?: number;

  /**
   * 布局自定义样式。官方是 StyleXStyles；Vue 版接受普通 CSS 属性对象或数组，
   * 合并进内联样式（ADR-5）。顺序照抄官方 `{...style, ...inlineStyle}`：
   * `columns` / `rows` 生成的 `grid-column` / `grid-row` 最后生效。
   */
  xstyle?: XStyle;
}
