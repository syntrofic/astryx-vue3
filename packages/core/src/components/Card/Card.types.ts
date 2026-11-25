// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Card/Card.tsx（类型部分）+ src/Card/index.ts

/**
 * @file Card.types.ts
 * @output CardVariantMap / CardVariant / CardProps / SizeValue
 * @position Card 的公共类型，与官方 `.d.ts` 逐条对齐。
 */

import type {Elevation, SizeValue, SpacingStep, XStyle} from '../../utils';

export type {SizeValue};

/**
 * Card 的可扩展变体映射。
 *
 * 主题包可通过 TypeScript 模块增强追加自定义变体：
 *
 * @example
 * ```ts
 * declare module '@syntrofic/core/Card' {
 *   interface CardVariantMap {
 *     brand: true;
 *   }
 * }
 * ```
 *
 * 主题规则里的 `backgroundColor` 应与 `--selectable-card-ring-color` 配对；
 * SelectableCard 用该变量给未知变体画选中环（默认 accent）。组件不可能知道
 * 主题填充色，因此由提供填充色的主题在同一条规则里挑环色。
 */
export interface CardVariantMap {
  default: true;
  transparent: true;
  muted: true;
  blue: true;
  cyan: true;
  gray: true;
  green: true;
  orange: true;
  pink: true;
  purple: true;
  red: true;
  teal: true;
  yellow: true;
}

/**
 * Card 的背景色变体（由 {@link CardVariantMap} 派生，可被主题增强）。
 *
 * - `default`：标准卡片背景 + 可见边框
 * - `transparent`：无背景、无可见边框 —— 只为分组、不增加视觉重量
 * - `muted`：弱化背景，用于弱化的卡片
 * - 非语义色板：`blue | cyan | gray | green | orange | pink | purple | red | teal | yellow`
 *   各使用对应的 `--color-background-<name>` 令牌（20% 透明度着色）
 *
 * 只有 `default` 画可见边框：其边框宽度会从内边距中扣除，使总内缩
 * （边框 + 内边距）等于 padding 令牌，内容几何与无边框变体完全一致。
 */
export type CardVariant = keyof CardVariantMap;

/**
 * 官方 `CardProps` 的 Vue 映射。
 *
 * 官方 `BaseProps<HTMLDivElement>` 中的 `className` / `style` / `id` / `role` /
 * `aria-*` / `data-*` / 原生事件处理器在 Vue 里走 attrs 透传（ADR-5），
 * 因此这里只保留组件自身声明的 props（`xstyle` 除外，见 ADR-5）。
 */
export interface CardProps {
  /** Additional class on the card surface. */
  className?: string;

  /** 卡片宽度。数字按像素处理，字符串原样使用。 */
  width?: SizeValue;

  /** 卡片高度。数字按像素处理，字符串原样使用。 */
  height?: SizeValue;

  /** 卡片最大宽度。 */
  maxWidth?: SizeValue;

  /** 卡片最小高度。 */
  minHeight?: SizeValue;

  /**
   * 卡片内部内边距（spacing 刻度）。
   *
   * 省略时读取主题的 card padding（无主题时回退 spacing 4）；
   * 传入 step 表示**显式覆盖主题默认值**。
   */
  padding?: SpacingStep;

  /**
   * 背景色变体。
   * @default 'default'
   */
  variant?: CardVariant;

  /**
   * 静止海拔（阴影深度）。`none` 为平面；`low`/`med`/`high` 映射到阴影令牌。
   * @default 'none'
   */
  elevation?: Elevation;

  /**
   * 布局自定义样式（外边距、定位、尺寸）。官方为 StyleXStyles；
   * Vue 版接受普通 CSS 属性对象或数组，合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}
