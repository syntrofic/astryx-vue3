// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/ToggleButton/ToggleButtonGroup.tsx（Context 部分）

/**
 * @file ToggleButtonGroupContext.ts
 * @input Vue provide/inject
 * @output ToggleButtonGroupContext / useToggleButtonGroup /
 *   ToggleButtonGroupOrientation / ToggleButtonGroupContextValue
 * @position ToggleButtonGroup ↔ ToggleButton 的组上下文（官方 createLayerScopedContext
 *   的 Vue 等价物：InjectionKey + provide/inject）。
 *
 * 与官方的语义差异：官方 context 由 React `useMemo` 生成、每次 render 更新；
 * Vue 版 provide 一个 `reactive()` 包装（`selectedValues` / `size` 为 computed），
 * 成员在 computed 中读取仍保持响应式。
 */

import {createLayerScopedContext} from '../Layer/layerScopedContext';
import {inject} from 'vue';
import type {ButtonSize} from '../Button';

export type ToggleButtonGroupOrientation = 'horizontal' | 'vertical';

export interface ToggleButtonGroupContextValue {
  /** Currently selected value(s). */
  selectedValues: Set<string>;
  /** Toggle a value on/off. */
  toggle: (value: string) => void;
  /** Group size default — individual buttons can override. */
  size?: ButtonSize;
  /** Group disabled state. */
  isDisabled?: boolean;
  /** The group tracks a press across its toggles that have a value。 */
  tracksPress?: boolean;
}

export const ToggleButtonGroupContext = createLayerScopedContext<ToggleButtonGroupContextValue | null>(
  'ToggleButtonGroupContext',
  1,
  null,
);

/**
 * Hook for ToggleButton to read group context.
 * Returns null when used outside a group.
 */
export function useToggleButtonGroup(): ToggleButtonGroupContextValue | null {
  return inject(ToggleButtonGroupContext, null);
}
