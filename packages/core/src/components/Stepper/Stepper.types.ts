// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Stepper/Stepper.tsx、Step.tsx、StepStatus.ts、
// StepperContext.ts 的类型部分。

/**
 * @file Stepper.types.ts
 * @input 无（纯类型）
 * @output StepperProps / StepperHorizontalOptions / StepperCollapsedVariant /
 *   StepProps / StepIndicatorPreset / StepStatus / StepperOrientation /
 *   StepperDensity / StepperIndicatorPosition 等官方导出类型
 * @position Stepper+Step 的公共类型面，与官方 index.ts 的导出集合逐条对齐。
 */

import type {VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

/** 布局方向（官方 `StepperOrientation`）。 */
export type StepperOrientation = 'horizontal' | 'vertical';

/** 步骤内边距密度（官方 `StepperDensity`）。 */
export type StepperDensity = 'compact' | 'balanced' | 'spacious';

/**
 * 指示器相对连接轨道的位置（官方 `StepperIndicatorPosition`）。
 * - `separated`：指示器位于标签行，与进度条分离（Astryx 原始布局）。
 * - `on-track`：指示器作为节点嵌入连接线，标签在其旁（垂直）或下方（水平）。
 */
export type StepperIndicatorPosition = 'separated' | 'on-track';

/** 水平布局收起后的呈现方式（官方 `StepperCollapsedVariant`）。 */
export type StepperCollapsedVariant =
  | 'withLabelAndControls'
  | 'withLabel'
  | 'hiddenLabel';

/** 水平布局选项（官方 `StepperHorizontalOptions`）。 */
export interface StepperHorizontalOptions {
  /**
   * 每个步骤在水平 Stepper 收起前分到的最小宽度（px）。
   * @default 112
   */
  minimumStepWidth: number;
  /**
   * 收起时的呈现方式。
   * - `withLabelAndControls`：当前步骤标签 + 上一步/下一步控件（仅当设置 `onStepClick` 时渲染控件）。
   * - `withLabel`：仅当前步骤标签。
   * - `hiddenLabel`：仅裸进度轨道，不渲染紧凑行。
   * @default 'withLabelAndControls'
   */
  collapsedVariant: StepperCollapsedVariant;
}

/**
 * Stepper 的 `children` 也可通过默认插槽传入，组件实例通过 `el` 暴露列表元素。
 */
export interface StepperProps {
  children?: VNodeChild;
  className?: string;
  /** 当前活动步骤的零基索引。 */
  activeStep: number;
  /**
   * 布局方向。
   * @default 'horizontal'
   */
  orientation?: StepperOrientation;
  /**
   * 点击步骤或紧凑摘要控件时调用（启用非线性导航）。
   * 水平 Stepper 收起后，导航转移到紧凑摘要控件，并跳过禁用步骤。
   */
  onStepClick?: (index: number) => void;
  /**
   * 描述步骤集合的可访问标签，应用于 `<ol>`。
   * @default 'Progress'（本地化）
   */
  label?: string;
  /**
   * 所有步骤的内边距密度。
   * @default 'balanced'
   */
  density?: StepperDensity;
  /**
   * 指示器相对连接轨道的位置。
   * @default 'separated'
   */
  indicatorPosition?: StepperIndicatorPosition;
  /**
   * 水平布局选项：`minimumStepWidth` 为每步收起阈值，
   * `collapsedVariant` 选择标签+控件 / 仅标签 / 裸轨道。
   * @default {minimumStepWidth: 112, collapsedVariant: 'withLabelAndControls'}
   */
  horizontalOptions?: StepperHorizontalOptions;
  /** 布局自定义样式（官方 StyleX 样式的 Vue 等价物，见 ADR-5）。 */
  xstyle?: XStyle;
}

/**
 * 内置指示器预设（官方 `StepIndicatorPreset`）。
 * - `auto`：未到达显示数字徽标，完成后显示对勾（默认）
 * - `number`：始终显示数字徽标
 * - `none`：无指示器
 */
export type StepIndicatorPreset = 'auto' | 'number' | 'none';

/**
 * 步骤的语义状态（官方 `StepStatus`），直接映射 Astryx 全局语义令牌：
 * - `accent` → `--color-accent`
 * - `success` → `--color-success`
 * - `warning` → `--color-warning`
 * - `error` → `--color-error`
 *
 * `status` **不是**生命周期枚举（completed/active 等由父级 `activeStep` 推导）；
 * 当前（进行中）步骤始终保留当前步骤指示器，无论 `status` 为何。它从不重着色轨道。
 */
export type StepStatus = 'accent' | 'success' | 'warning' | 'error';

/**
 * Step 的节点内容可用 VNode props 或对应插槽。
 */
export interface StepProps {
  children?: VNodeChild;
  className?: string;
  endContent?: VNodeChild;
  /** 此步骤的零基索引，用于相对父级 `activeStep` 推导进度。 */
  step: number;
  /** 步骤标签文本。 */
  label: string;
  /** 标签下方的可选描述。 */
  description?: string;
  /**
   * 步骤的语义状态，映射全局语义令牌（`accent`/`success`/`warning`/`error`）。
   * 在默认 `auto` 指示器模式下同时设置指示器颜色与对应字形；从不重着色轨道。
   */
  status?: StepStatus;
  /**
   * 禁用此步骤的交互（保留焦点与 `aria-disabled`，仅阻止激活）。
   * @default false
   */
  isDisabled?: boolean;
  /**
   * 将步骤标记为可选，在标签后追加 "Optional" 提示。
   * @default false
   */
  isOptional?: boolean;
  /**
   * 指示器内容：预设字符串、自定义节点，或 `indicator` 插槽。
   * @default 'auto'
   */
  indicator?: StepIndicatorPreset | VNodeChild;
  /**
   * 步骤的垂直内边距；未设置时回退到 Stepper 级 `density`。
   */
  density?: StepperDensity;
  /** 布局自定义样式（ADR-5）。 */
  xstyle?: XStyle;
}

/** 步骤注册时上报给 Stepper 的选项（官方 `StepperRegistrationOptions`）。 */
export interface StepperRegistrationOptions {
  /** 读取步骤当前禁用状态。 */
  getIsDisabled?: () => boolean;
}

/** Stepper 向 Step 暴露的公开上下文（官方 `StepperContextValue`）。 */
export interface StepperContextValue {
  activeStep: number;
  /**
   * Stepper 上一次渲染时的 `activeStep`：Step 用它判断本次变化是否是
   * 「前进恰好一步」（唯一会播放连接线填充动画的变化）。首渲染等于 `activeStep`。
   */
  previousActiveStep: number;
  orientation: StepperOrientation;
  isNonLinear: boolean;
  onStepClick: ((index: number) => void) | null;
  density: StepperDensity;
  indicatorPosition: StepperIndicatorPosition;
  /** 注册步骤索引与可选禁用状态读取器；返回清理函数。 */
  registerStep: (
    index: number,
    options?: StepperRegistrationOptions,
  ) => () => void;
}

/** 包内 Stepper ↔ Step 协调上下文（官方 `StepperInternalContextValue`，不公开导出）。 */
export interface StepperInternalContextValue extends StepperContextValue {
  /** 已注册步骤数，用于推导紧凑阈值。 */
  stepCount: number;
  /** 水平 Stepper 当前是否处于紧凑布局。 */
  isCompact: boolean;
  /** 当前步骤紧凑摘要的 Portal 目标元素。 */
  summarySlot: HTMLElement | null;
}
