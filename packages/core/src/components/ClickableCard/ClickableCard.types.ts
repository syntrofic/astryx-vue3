// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/ClickableCard/ClickableCard.tsx（类型部分）

/**
 * @file ClickableCard.types.ts
 * @output ClickableCardProps
 * @position ClickableCard 的公共类型，与官方 `.d.ts` 逐条对齐。
 */

import type {Elevation, SizeValue, SpacingStep, XStyle} from '../../utils';
import type {CardVariant} from '../Card';

/**
 * 官方 `ClickableCardProps` 的 Vue 映射。
 *
 * 官方 `BaseProps` 中的 `className` / `style` / `id` / `aria-*` / `data-*` 及
 * 其余原生事件在 Vue 里走 attrs 透传（ADR-5）。`onClick` / `onMouseUp` /
 * `onPointerDown` 被官方组件消费（不是直接绑到根元素的原生监听），因此显式声明。
 */
export interface ClickableCardProps {
  /** Additional class on the card surface. */
  className?: string;

  /**
   * 可访问名称（`aria-label`）。当卡片有可见文本承担标签时，传入同一段文本，
   * 使屏幕阅读器读到的名称与视觉一致。
   */
  label: string;

  /** 点击处理器：只在卡片表面触发（嵌套交互元素上不触发）。 */
  onClick?: (event: MouseEvent) => void;

  /** 鼠标抬起处理器（官方与内部中间键导航组合后调用）。 */
  onMouseUp?: (event: MouseEvent) => void;

  /** 指针按下处理器（官方与内部按压取消组合后调用）。 */
  onPointerDown?: (event: PointerEvent) => void;

  /**
   * 导航地址。提供后点击卡片即导航；Ctrl/Cmd+click 在新标签打开。
   */
  href?: string;

  /**
   * `href` 导航的链接 target。
   * @default '_self'
   */
  target?: string;

  /**
   * 禁用卡片。禁用的卡片保留 tab 停点并暴露 `aria-disabled`；激活被阻止，
   * 禁用链接卡片不渲染真实目的地。
   * @default false
   */
  isDisabled?: boolean;

  /**
   * 卡片内部内边距（spacing 刻度）。省略时读取主题 card 默认内边距。
   * 官方 doc 标注默认 4，但实现把 `undefined` 交给 Card 的主题默认链，故与 Card 一致。
   * @default 4（实现上是"主题默认"，无主题时回退 spacing-4）
   */
  padding?: SpacingStep;

  /**
   * 背景色变体。
   * @default 'default'
   */
  variant?: CardVariant;

  /**
   * 静止海拔（阴影深度）。可点击卡片常抬高以提示整卡可点。
   * @default 'none'
   */
  elevation?: Elevation;

  /** 卡片宽度。 */
  width?: SizeValue;

  /** 卡片高度。 */
  height?: SizeValue;

  /** 卡片最大宽度。 */
  maxWidth?: SizeValue;

  /**
   * 布局自定义样式（外边距、定位、尺寸）。官方为 StyleXStyles；
   * Vue 版接受普通 CSS 属性对象或数组，合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}
