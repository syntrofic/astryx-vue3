// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Center/Center.tsx（类型部分）

/**
 * @file Center.types.ts
 * @output CenterProps / CenterAxis
 * @position Center 组件公共类型，与官方 .d.ts 逐条对齐。
 */

import type {SizeValue, SpacingStep, XStyle} from '../../utils';

/**
 * 居中模式。横向书写时：
 * - `both`：在 flex 主轴与交叉轴同时居中（默认）
 * - `horizontal`：在 flex 主轴/行内轴居中
 * - `vertical`：在 flex 交叉轴/块轴居中
 *
 * 纵向书写时，单轴行为仍跟随逻辑 flex 轴，而不是属性名暗示的物理轴；`both` 仍居中两轴。
 */
export type CenterAxis = 'both' | 'horizontal' | 'vertical';

/**
 * 官方 `CenterProps` 的 Vue 映射。
 *
 * 官方 `BaseProps<HTMLDivElement>` 上的 `className` / `style` / `id` / `aria-*` /
 * `data-*` / 原生事件在 Vue 里走 attrs 透传（ADR-5）；`ref` 由模板 ref +
 * `defineExpose({el})` 承接。官方 Center 不接受 `as`，根元素固定为 `div`。
 */
export interface CenterProps {
  /** Additional class on the centering container. */
  className?: string;

  /**
   * 居中模式。
   * @default 'both'
   */
  axis?: CenterAxis;

  /**
   * 容器宽度。数字按 px 处理，字符串原样使用（如 `'100%'`）。
   *
   * 官方是 StyleX 动态样式 → Vue 版走「CSS 变量 + 类规则」（ADR-4），
   * 可被无层消费者 CSS 覆写。
   */
  width?: SizeValue;

  /** 容器高度。数字按 px 处理，字符串原样使用。 */
  height?: SizeValue;

  /** 容器最大宽度。数字按 px 处理，字符串原样使用。 */
  maxWidth?: SizeValue;

  /** 容器最小高度。数字按 px 处理，字符串原样使用。 */
  minHeight?: SizeValue;

  /**
   * 四边内边距（spacing 刻度：0、0.5、1、1.5、2、3、4、5、6、8、10）。
   * 与 `Stack`、`Card`、`LayoutContent`、`LayoutPanel` 的 `padding` 一致。
   */
  padding?: SpacingStep;

  /** 行内轴内边距；两者同时设置时覆盖 `padding` 的行内轴。 */
  paddingInline?: SpacingStep;

  /** 行内起始内边距；仅在该边覆盖 `paddingInline` 与 `padding`。 */
  paddingInlineStart?: SpacingStep;

  /** 行内结束内边距；仅在该边覆盖 `paddingInline` 与 `padding`。 */
  paddingInlineEnd?: SpacingStep;

  /** 块轴内边距；两者同时设置时覆盖 `padding` 的块轴。 */
  paddingBlock?: SpacingStep;

  /** 块轴起始内边距；仅在该边覆盖 `paddingBlock` 与 `padding`。 */
  paddingBlockStart?: SpacingStep;

  /** 块轴结束内边距；仅在该边覆盖 `paddingBlock` 与 `padding`。 */
  paddingBlockEnd?: SpacingStep;

  /**
   * 是否使用 `inline-flex`（适合文本/图标）。
   * @default false
   */
  isInline?: boolean;

  /**
   * 布局自定义样式（外边距、定位、尺寸）。官方是 StyleXStyles；Vue 版接受
   * 普通 CSS 属性对象或数组，合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}
