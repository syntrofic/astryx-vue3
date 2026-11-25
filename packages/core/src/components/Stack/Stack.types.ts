// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Stack/Stack.tsx 与 src/Stack/stack.stylex.ts（类型部分）

/**
 * @file Stack.types.ts
 * @output StackProps / StackAlignment / StackDirection / StackMainAlignment /
 *   StackCrossAlignment / StackWrap
 * @position Stack 组件公共类型，与官方 .d.ts 逐条对齐。
 */

import type {Component} from 'vue';
import type {SizeValue, SpacingStep, XStyle} from '../../utils';

/**
 * 交叉轴对齐方式（官方 `alignItemsStyles` 的键）。
 *
 * - 对 HStack：垂直方向对齐
 * - 对 VStack：水平方向对齐
 */
export type StackCrossAlignment = 'center' | 'end' | 'start' | 'stretch';

/**
 * 主轴对齐方式（官方 `justifyContentStyles` 的键）。
 *
 * - 对 HStack：水平方向对齐
 * - 对 VStack：垂直方向对齐
 */
export type StackMainAlignment = 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly';

/**
 * Stack 方向（官方 `directionStyles` 的键）。
 * - `horizontal`：项目沿行内轴排列，RTL 下从右到左（等价 HStack）
 * - `vertical`：项目从上到下（等价 VStack）
 */
export type StackDirection = 'horizontal' | 'vertical';

/**
 * Flex 换行行为（官方 `wrapStyles` 的键）。
 * - `nowrap`：单行（默认）
 * - `wrap`：换到下一行
 * - `wrap-reverse`：换到上一行
 */
export type StackWrap = 'nowrap' | 'wrap' | 'wrap-reverse';

/**
 * Stack 接受的对齐值：主轴与交叉轴对齐值的并集。
 *
 * 合法值取决方向与轴：
 * - 主轴（horizontal 时 hAlign、vertical 时 vAlign）：
 *   `'start' | 'center' | 'end' | 'between' | 'around' | 'evenly'`
 * - 交叉轴（horizontal 时 vAlign、vertical 时 hAlign）：
 *   `'start' | 'center' | 'end' | 'stretch'`
 */
export type StackAlignment = StackMainAlignment | StackCrossAlignment;

/**
 * 官方 `StackProps` 的 Vue 映射。
 *
 * 官方 `BaseProps<HTMLElement>` 上的 `style` / `id` / `aria-*` /
 * `role` / `data-*` / 原生事件处理器在 Vue 里走 attrs 透传（ADR-5），
 * `ref` 由组件模板 ref + `defineExpose({el})` 承接，因此这里只保留组件自身声明的 props。
 */
export interface StackProps {
  /** Additional class names applied to the rendered element. */
  className?: string;
  /**
   * 布局方向。
   * @default 'vertical'
   */
  direction?: StackDirection;

  /**
   * 水平方向对齐。
   * - `direction='horizontal'` 时：主轴（justify-content），
   *   接受 `'start' | 'center' | 'end' | 'between' | 'around' | 'evenly'`
   * - `direction='vertical'` 时：交叉轴（align-items），
   *   接受 `'start' | 'center' | 'end' | 'stretch'`
   */
  hAlign?: StackAlignment;

  /**
   * 垂直方向对齐。
   * - `direction='horizontal'` 时：交叉轴（align-items），
   *   接受 `'start' | 'center' | 'end' | 'stretch'`
   * - `direction='vertical'` 时：主轴（justify-content），
   *   接受 `'start' | 'center' | 'end' | 'between' | 'around' | 'evenly'`
   */
  vAlign?: StackAlignment;

  /**
   * 主轴对齐别名，按 `direction` 解析：
   * - `horizontal` → `hAlign`（justify-content）
   * - `vertical` → `vAlign`（justify-content）
   */
  justify?: StackMainAlignment;

  /**
   * 交叉轴对齐别名，按 `direction` 解析：
   * - `horizontal` → `vAlign`（align-items）
   * - `vertical` → `hAlign`（align-items）
   */
  align?: StackCrossAlignment;

  /**
   * 容器宽度。数字按 px 处理，字符串原样使用（如 `'100%'`）。
   *
   * 官方以**内联样式**输出（非 StyleX 动态样式），并覆盖调用方 `style` 中的同值。
   */
  width?: SizeValue;

  /**
   * 容器高度。数字按 px 处理，字符串原样使用。
   */
  height?: SizeValue;

  /**
   * 容器最大宽度。数字按 px 处理，字符串原样使用。
   */
  maxWidth?: SizeValue;

  /**
   * 容器最小高度。数字按 px 处理，字符串原样使用。
   */
  minHeight?: SizeValue;

  /**
   * 项目间距，spacing 刻度：0、0.5、1、1.5、2、3、4、5、6、8、10。
   */
  gap?: SpacingStep;

  /**
   * 四边内边距（spacing 刻度）。
   * 与 `Card`、`LayoutContent`、`LayoutPanel` 的 `padding` 语义一致。
   */
  padding?: SpacingStep;

  /**
   * 行内（水平）内边距（spacing 刻度）。两者同时设置时覆盖 `padding` 的行内轴。
   */
  paddingInline?: SpacingStep;

  /**
   * 行内起始内边距（逻辑边：LTR 左边、RTL 右边）。
   * 仅在该边覆盖 `paddingInline` 与 `padding`。
   */
  paddingInlineStart?: SpacingStep;

  /**
   * 行内结束内边距（逻辑边：LTR 右边、RTL 左边）。
   * 仅在该边覆盖 `paddingInline` 与 `padding`。
   */
  paddingInlineEnd?: SpacingStep;

  /**
   * 块轴（垂直）内边距（spacing 刻度）。两者同时设置时覆盖 `padding` 的块轴。
   */
  paddingBlock?: SpacingStep;

  /**
   * 块轴起始内边距（top）。仅在该边覆盖 `paddingBlock` 与 `padding`。
   */
  paddingBlockStart?: SpacingStep;

  /**
   * 块轴结束内边距（bottom）。仅在该边覆盖 `paddingBlock` 与 `padding`。
   */
  paddingBlockEnd?: SpacingStep;

  /**
   * 开启滚动溢出（`overflow: auto`）。
   *
   * 与 `LayoutContent` / `LayoutPanel` 的 `isScrollable` 语义一致。当 Stack 自身
   * 是需要滚动的 flex 子项时，配合父级 `StackItem size="fill" isScrollable`
   * 使用（StackItem 提供 flex 滚动区所需的 `min-height: 0` 重置）。
   * @default false
   */
  isScrollable?: boolean;

  /**
   * 是否换行。
   * @default 'nowrap'
   */
  wrap?: StackWrap;

  /**
   * 渲染的元素类型。
   * @default 'div'
   */
  as?: string | Component;

  /**
   * 布局自定义样式（外边距、定位、尺寸）。官方是 StyleXStyles；Vue 版接受
   * 普通 CSS 属性对象或数组，合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}
