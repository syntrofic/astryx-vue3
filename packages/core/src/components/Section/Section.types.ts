// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Section/Section.tsx、index.ts（类型部分）

/**
 * @file Section.types.ts
 * @output SectionProps / SectionVariant / SectionVariantMap
 * @position Section 组件公共类型，与官方 .d.ts 逐条对齐。
 */

import type {SizeValue, SpacingStep, XStyle} from '../../utils';

/**
 * Section 的可扩展变体表（官方 `index.ts` 的 `SectionVariantMap`）。
 *
 * 主题包可以通过 TypeScript 模块扩充追加自定义变体：
 *
 * ```ts
 * declare module '@syntrofic/core/Section' {
 *   interface SectionVariantMap {
 *     elevated: true;
 *   }
 * }
 * ```
 */
export interface SectionVariantMap {
  section: true;
  transparent: true;
  muted: true;
}

/**
 * Section 的视觉变体（官方 `keyof SectionVariantMap`）。
 * - `section`：surface 背景色（默认）
 * - `transparent`：完全透明背景
 * - `muted`：muted 背景色
 */
export type SectionVariant = keyof SectionVariantMap;

/**
 * 官方 `SectionProps` 的 Vue 映射。
 *
 * 官方 `BaseProps<HTMLElement>` 上的 `className` / `style` / `id` / `aria-*` /
 * `role` / `data-*` / 原生事件在 Vue 里走 attrs 透传（ADR-5），作用于**外层** div；
 * `ref` 由模板 ref + `defineExpose({el})` 承接（官方 ref 也是外层 div）。
 */
export interface SectionProps {
  /** Additional class on the outer section container. */
  className?: string;

  /**
   * 视觉变体。
   * @default 'section'
   */
  variant?: SectionVariant;

  /** Section 宽度。数字按 px 处理，字符串原样使用。 */
  width?: SizeValue;

  /** Section 高度。数字按 px 处理，字符串原样使用。 */
  height?: SizeValue;

  /** Section 最大宽度。数字按 px 处理，字符串原样使用。 */
  maxWidth?: SizeValue;

  /** Section 最小高度。数字按 px 处理，字符串原样使用。 */
  minHeight?: SizeValue;

  /**
   * 需要出现分隔线的边。`start` / `end` 是逻辑边（跟随 RTL）。
   * @example
   * ```
   * :dividers="['top', 'bottom']"
   * ```
   */
  dividers?: ('top' | 'bottom' | 'start' | 'end')[];

  /**
   * Section 内部 padding（spacing 刻度：0、0.5、1、1.5、2、3、4、5、6、8、10）。
   *
   * 不传时使用主题的 section 默认内边距（`--astryx-section-padding*`，回退
   * `var(--spacing-4)`）；传值时把实际生效的内边距通过 `--_section-padding-propagated`
   * 传给嵌套 Section。
   * @default 4
   */
  padding?: SpacingStep;

  /** 行内（水平）padding 覆盖：只覆盖行内轴，块轴保留 `padding` 或主题默认。 */
  paddingInline?: SpacingStep;

  /** 行内起始 padding 覆盖（逻辑边：LTR 左边、RTL 右边）；只影响该边。 */
  paddingInlineStart?: SpacingStep;

  /** 行内结束 padding 覆盖（逻辑边：LTR 右边、RTL 左边）；只影响该边。 */
  paddingInlineEnd?: SpacingStep;

  /** 块轴（垂直）padding 覆盖：只覆盖块轴，行内轴保留 `padding` 或主题默认。 */
  paddingBlock?: SpacingStep;

  /** 块轴起始 padding 覆盖（top）；只影响该边。 */
  paddingBlockStart?: SpacingStep;

  /** 块轴结束 padding 覆盖（bottom）；只影响该边。 */
  paddingBlockEnd?: SpacingStep;

  /**
   * 布局自定义样式（外边距、定位、尺寸）。官方是 StyleXStyles；Vue 版接受
   * 普通 CSS 属性对象或数组，合并进**外层**元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}
