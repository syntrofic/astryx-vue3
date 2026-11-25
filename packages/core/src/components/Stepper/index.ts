// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 @astryxdesign/core@0.7.17 src/Stepper/index.ts 的导出集合。

/**
 * @file index.ts
 * @input Stepper + Step 组件、其类型与上下文 hook
 * @output `Stepper` / `Step` / `useStepperContext` 与官方 index.ts 的类型集合
 * @position `@syntrofic/core/Stepper` 子路径入口。
 *
 * 官方 `index.ts` 的导出逐项对齐：
 * - `Stepper`、`StepperCollapsedVariant`、`StepperHorizontalOptions`、`StepperProps`
 * - `Step`、`StepProps`、`StepIndicatorPreset`
 * - `StepStatus`
 * - `useStepperContext`、`StepperContextValue`、`StepperRegistrationOptions`、
 *   `StepperOrientation`、`StepperIndicatorPosition`
 *
 * 包内实现件（`StepperContext` 的 internal 变体、`StepIndicator.vue`、
 * `StepLabelRow.vue`、`translations.ts`）不导出，与官方内部边界一致。
 */

import Step from './Step.vue';
import Stepper from './Stepper.vue';

export type {
  StepIndicatorPreset,
  StepProps,
  StepStatus,
  StepperCollapsedVariant,
  StepperContextValue,
  StepperHorizontalOptions,
  StepperIndicatorPosition,
  StepperOrientation,
  StepperProps,
  StepperRegistrationOptions,
} from './Stepper.types';

export {useStepperContext} from './StepperContext';
export {Step, Stepper};
