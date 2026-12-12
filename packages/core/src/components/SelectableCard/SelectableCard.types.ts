// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/SelectableCard/SelectableCard.tsx（类型部分）

/**
 * @file SelectableCard.types.ts
 * @output SelectableCardProps
 * @position SelectableCard 的公共类型，与官方 `.d.ts` 逐条对齐。
 */

import type {Elevation, SizeValue, SpacingStep, XStyle} from '../../utils';
import type {CardVariant} from '../Card';

/**
 * 官方 `SelectableCardProps`（`Omit<BaseProps, 'onChange'>`）的 Vue 映射。
 *
 * 官方 `onChange(isSelected)` 按 ADR-5 映射为组件事件：`emit('change', isSelected)`，
 * 同时提供 `update:isSelected`（支持 `v-model:is-selected`）。React 迁移写法
 * `:onChange="fn"` 在 Vue 中同样可用（声明 emits 后 `onChange` 即事件监听属性）。
 * 其余 BaseProps（`className` / `style` / `id` / `aria-*` / `data-*` / 原生事件）
 * 走 attrs 透传；`onClick` / `onMouseUp` / `onPointerDown` / `onClickCapture`
 * 被官方组件消费，因此显式声明。
 */
export interface SelectableCardProps {
  value?: undefined;
  /** Additional class on the card surface. */
  className?: string;

  /** 可访问名称（`aria-label`）。 */
  label: string;

  /** 受控的选中状态。为 true 时卡片显示内嵌 accent 边框/环。 */
  isSelected: boolean;

  /** Called when the card requests a new selection state. */
  onChange?: (isSelected: boolean) => void;

  /** 禁用卡片。禁用卡片仍可聚焦（tabIndex 0）并暴露 `aria-disabled`。 */
  isDisabled?: boolean;

  /** 点击处理器（官方与内部切换逻辑组合后调用）。 */
  onClick?: (event: MouseEvent) => void;

  /** 鼠标抬起处理器（官方与内部处理器组合后调用）。 */
  onMouseUp?: (event: MouseEvent) => void;

  /** 指针按下处理器（官方与内部按压取消组合后调用）。 */
  onPointerDown?: (event: PointerEvent) => void;

  /**
   * 捕获阶段的点击处理器。官方用它把「卡片内打开的浮层里的点击」在捕获阶段
   * 交给消费方（兼容路径）；Vue 版同样组合后挂到根元素捕获阶段。
   */
  onClickCapture?: (event: MouseEvent) => void;

  /**
   * 卡片内部内边距（spacing 刻度）。省略时读取主题 card 默认内边距。
   * @default 4（实现上是"主题默认"，无主题时回退 spacing-4）
   */
  padding?: SpacingStep;

  /**
   * 背景色变体。
   * @default 'default'
   */
  variant?: CardVariant;

  /**
   * 静止海拔（阴影深度）。选中环叠加在阴影之上，选中卡片保留海拔。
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

/** A card whose selection and form value are owned by SelectableCardGroup. */
export interface SelectableCardMemberProps extends Omit<SelectableCardProps, 'isSelected' | 'onChange' | 'value'> {
  value: string;
  isSelected?: never;
  onChange?: never;
}
