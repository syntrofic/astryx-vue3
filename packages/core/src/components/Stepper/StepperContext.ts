// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Stepper/StepperContext.ts

/**
 * @file StepperContext.ts
 * @input —
 * @output StepperContext / StepperInternalContext 两个 InjectionKey，
 *   useStepperContext（公开读取）与 useStepperInternalContext（Step 包内使用）
 * @position Stepper ↔ Step 通信上下文。
 *
 * 公开上下文（`StepperContextValue`）是受支持的读取面；内部上下文在其上追加
 * 紧凑布局协调字段（`stepCount`/`isCompact`/`summarySlot`），不导出到包入口。
 */

import {createLayerScopedContext} from '../Layer/layerScopedContext';
import {inject, type InjectionKey} from 'vue';
import type {
  StepperContextValue,
  StepperInternalContextValue,
} from './Stepper.types';

export const StepperContext = createLayerScopedContext<StepperContextValue | null>(
  'StepperContext',
  1,
  null,
);

export const StepperInternalContext = createLayerScopedContext<StepperInternalContextValue | null>(
  'StepperInternalContext',
  1,
  null,
);

function useContextValue<T>(context: InjectionKey<T | null>, hookName: string): T {
  const ctx = inject(context, null);
  if (ctx == null) {
    throw new Error(
      `${hookName} must be used within Stepper. Wrap your Step in <Stepper>.`,
    );
  }
  return ctx as T;
}

/** 包内上下文读取，供内置 Step 使用（官方 `useStepperInternalContext`）。 */
export function useStepperInternalContext(): StepperInternalContextValue {
  return useContextValue(StepperInternalContext, 'useStepperInternalContext');
}

/**
 * 读取外层 Stepper 的公开上下文（官方 `useStepperContext`）。
 *
 * 步骤数、紧凑状态、摘要 Portal 协调等内部字段有意不在此返回类型中。
 */
export function useStepperContext(): StepperContextValue {
  return useContextValue(StepperContext, 'useStepperContext');
}
