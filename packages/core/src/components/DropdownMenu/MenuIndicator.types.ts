// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Indicator/CheckboxIndicator.tsx、RadioIndicator.tsx

/**
 * @file MenuIndicator.types.ts
 * @input 无
 * @output MenuIndicatorProps / MenuIndicatorState / MenuIndicatorKind
 * @position DropdownMenu 家族内部（装饰性指示器）。
 */

/** 指示器视觉状态（官方 IndicatorState 子集）。 */
export type MenuIndicatorState = 'checked' | 'unchecked' | 'mixed';

/** 指示器类型。 */
export type MenuIndicatorKind = 'checkbox' | 'radio';

/** 指示器尺寸（官方 IndicatorSize 子集，与菜单行尺寸同刻度）。 */
export type MenuIndicatorSize = 'sm' | 'md';

export interface MenuIndicatorProps {
  /** checkbox 或 radio。 */
  kind: MenuIndicatorKind;
  /** 视觉状态。 @default 'unchecked' */
  state?: MenuIndicatorState;
  /** 控制件尺寸。 @default 'md' */
  size?: MenuIndicatorSize;
  /** 禁用态（反射 data-disabled）。 @default false */
  isDisabled?: boolean;
}
