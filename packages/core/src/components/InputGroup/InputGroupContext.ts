// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/InputGroup/InputGroupContext.ts（37 行）
//           + src/InputGroup/InputGroupInternalContext.ts（19 行）
//           + src/SizeContext/（useSize 的组内尺寸来源）

/**
 * @file InputGroupContext.ts
 * @input Vue provide/inject
 * @output InputGroupContext / useInputGroup / InputGroupContextValue /
 *   InputGroupInternalContext / useInputGroupInternal / useSize / InputGroupSize
 * @position 组上下文；输入控件读取它做「组内几何」与 aria 关联，Button 加号读取它
 *   做同形接合；内部禁用状态沿组继承。
 *
 * 组几何与禁用上下文在 Layer 内容边界重置。尺寸由独立的 SizeContext 提供。
 */

import {
  computed,
  inject,
  toValue,
  type ComputedRef,
  type MaybeRef,
} from 'vue';
import {createLayerScopedContext} from '../Layer/layerScopedContext';

export {useSize} from '../SizeContext';

/** 组尺寸（官方 InputGroupSize / SizeContext 的尺寸枚举）。 */
export type InputGroupSize = 'sm' | 'md' | 'lg';

export interface InputGroupContextValue {
  isInGroup: true;
  /** ID of the group label element, for aria-labelledby composition. */
  labelID: string;
  /** IDs of helper/status text owned by the group, for aria-describedby composition. */
  describedByIDs?: string;
}

export const InputGroupContext = createLayerScopedContext<MaybeRef<InputGroupContextValue | null>>(
  'InputGroupContext',
  1,
  null,
);

/**
 * Hook for input components to detect when inside an InputGroup.
 * Returns null when used outside a group.
 */
export function useInputGroup(): InputGroupContextValue | null {
  const injected = inject(InputGroupContext, null);
  const initial = toValue(injected);
  if (!initial) return null;
  return {
    isInGroup: true,
    get labelID() { return toValue(injected)?.labelID ?? initial.labelID; },
    get describedByIDs() { return toValue(injected)?.describedByIDs; },
  };
}

/**
 * 响应式版本的组上下文（Vue 增补）：组 size/describedByIDs 变化时更新。
 */
export function useInputGroupContext(): ComputedRef<InputGroupContextValue | null> {
  const injected = inject(InputGroupContext, null);
  return computed(() => (injected == null ? null : toValue(injected)));
}

/**
 * 包内状态上下文：嵌套组的禁用状态沿组继承（官方 InputGroupInternalContext）。
 */
export interface InputGroupInternalContextValue {
  isDisabled: boolean;
}

export const InputGroupInternalContext = createLayerScopedContext<MaybeRef<InputGroupInternalContextValue>>(
  'InputGroupInternalContext',
  1,
  {isDisabled: false},
);

/** 读取内部组状态；不在组内时返回官方默认 `{isDisabled: false}`。 */
export function useInputGroupInternal(): InputGroupInternalContextValue {
  const injected = inject(InputGroupInternalContext, null);
  return {get isDisabled() { return toValue(injected)?.isDisabled ?? false; }};
}
