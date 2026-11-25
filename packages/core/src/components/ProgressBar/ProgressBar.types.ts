// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/ProgressBar/ProgressBar.tsx + index.ts（类型部分）

/**
 * @file ProgressBar.types.ts
 * @output ProgressBarVariantMap / ProgressBarVariant / ProgressBarMark / ProgressBarProps
 * @position ProgressBar 组件公共类型，与官方 .d.ts 逐条对齐。
 */

import type {XStyle} from '../../utils';

/**
 * 扩展点：主题包通过 module augmentation 增加自定义变体（与官方同名同义）。
 *
 * @example
 * ```ts
 * declare module '@syntrofic/core/ProgressBar' {
 *   interface ProgressBarVariantMap {
 *     brand: true;
 *   }
 * }
 * ```
 */
export interface ProgressBarVariantMap {
  accent: true;
  success: true;
  warning: true;
  neutral: true;
  error: true;
}

/** 进度条变体（映射到语义颜色令牌）。 */
export type ProgressBarVariant = keyof ProgressBarVariantMap;

/**
 * 轨道上的固定目标标记（对象形状与 Slider 的 `marks` 一致）。
 */
export interface ProgressBarMark {
  /**
   * 标记在 `0..max` 刻度上的位置（与 `value` 同一刻度）。
   * 超出范围的值会被夹到轨道两端。
   */
  value: number;

  /**
   * 标记名（必填）：它是标记的可访问名，也是悬停/键盘聚焦时 Tooltip 的文本。
   */
  label: string;
}

/**
 * 官方 `ProgressBarProps` 的 Vue 映射。
 *
 * 官方 `BaseProps<HTMLDivElement>` 的 `className` / `style` / `data-*` / 原生事件
 * 走 Vue attrs 透传（ADR-5）。
 */
export interface ProgressBarProps {
  'data-testid'?: string;
  className?: string;

  /**
   * 当前进度值。`isIndeterminate` 为 true 时忽略。
   */
  value?: number;

  /**
   * 进度最大值。
   *
   * @default 100
   */
  max?: number;

  /** 进度条的可访问标签（必填）。除非 `isLabelHidden`，否则在进度条上方可见。 */
  label: string;

  /**
   * 标签仅对屏幕阅读器可见（视觉隐藏）。
   *
   * @default false
   */
  isLabelHidden?: boolean;

  /**
   * 在标签旁显示格式化后的数值（如 "75%"）。`isIndeterminate` 为 true 时忽略。
   *
   * @default false
   */
  hasValueLabel?: boolean;

  /**
   * 自定义数值标签格式化函数。
   *
   * @default (value, max) => `${Math.round((value / max) * 100)}%`
   */
  formatValueLabel?: (value: number, max: number) => string;

  /**
   * 视觉变体，映射到语义颜色令牌。
   *
   * @default 'accent'
   */
  variant?: ProgressBarVariant;

  /**
   * 显示不确定进度的动画指示器（加载、处理中等未知进度场景）。
   * `value` 与 `hasValueLabel` 在此模式下被忽略。减少动效时原地脉冲而非滑动。
   *
   * @default false
   */
  isIndeterminate?: boolean;

  /**
   * 轨道上的固定目标标记（如目标线），与 `value` 同一 `0..max` 刻度。
   * 不确定模式下忽略。
   */
  marks?: ReadonlyArray<ProgressBarMark>;

  /**
   * 视觉禁用：填充与文字使用禁用色（取消/失效的操作）。
   *
   * @default false
   */
  isDisabled?: boolean;

  /**
   * 布局自定义样式（外边距、定位、尺寸）。官方是 StyleXStyles；Vue 版接受
   * 普通 CSS 属性对象或数组，合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}
