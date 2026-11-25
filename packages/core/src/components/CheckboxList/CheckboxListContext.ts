// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CheckboxList/CheckboxListContext.tsx
//           + src/CheckboxList/requiredGroup.ts（Vue 等价物）

/**
 * @file CheckboxListContext.ts
 * @input CheckboxList 的集合状态与 List 密度/分隔线
 * @output CheckboxListContext / ListContext（InjectionKey）、RequiredGroup、
 *   provide/use 助手
 * @position 组与项之间的上下文；Vue 版用 provide/inject 替代 React Context。
 *   官方 `createLayerScopedContext` 的 Layer 边界语义未移植（Layer 未移植），
 *   当前为普通注入；ListContext 为内部等价物（List 组件 Tier 4 未移植）。
 */

import {createLayerScopedContext} from '../Layer/layerScopedContext';
import {
  inject,
  provide,
  ref,
  type ComputedRef,
  type InjectionKey,
} from 'vue';
import type {InputStatusType} from '../Field/types';
import type {CheckboxListDensity} from './CheckboxList.types';

/**
 * 官方 `requiredGroup`：浏览器没有「复选框组必填」，因此在没有任何勾选时把
 * 原生 `required` 落在**首个可用**的 checkbox 上；一旦有勾选就全部撤下。
 * Vue 版用响应式注册表实现同一语义（不依赖 MutationObserver：
 * 注册/状态变化/顺序变化时重算）。
 */
export interface RequiredGroup {
  /** 注册一个 checkbox；返回注销函数。 */
  register: (
    key: symbol,
    state: {isChecked: boolean; isEnabled: boolean},
  ) => () => void;
  /** 更新一个 checkbox 的状态。 */
  update: (
    key: symbol,
    state: {isChecked: boolean; isEnabled: boolean},
  ) => void;
  /** 当前应携带原生 `required` 的 checkbox key（没有则为 null）。 */
  target: () => symbol | null;
}

export function createRequiredGroup(): RequiredGroup {
  const boxes = new Map<
    symbol,
    {isChecked: boolean; isEnabled: boolean; order: number}
  >();
  /** 变更版本号：让读取 `target()` 的 computed / watch 响应式重算。 */
  const version = ref(0);
  let counter = 0;
  const target = (): symbol | null => {
    void version.value;
    const entries = [...boxes.entries()].sort(
      (a, b) => a[1].order - b[1].order,
    );
    const isEmpty = !entries.some(([, box]) => box.isChecked);
    if (!isEmpty) return null;
    return entries.find(([, box]) => box.isEnabled)?.[0] ?? null;
  };
  return {
    register(key, state) {
      boxes.set(key, {...state, order: counter++});
      version.value += 1;
      return () => {
        boxes.delete(key);
        version.value += 1;
      };
    },
    update(key, state) {
      const existing = boxes.get(key);
      if (existing == null) return;
      existing.isChecked = state.isChecked;
      existing.isEnabled = state.isEnabled;
      version.value += 1;
    },
    target,
  };
}

/** 官方 `CheckboxListContextValue`。 */
export interface CheckboxListContextValue {
  /** collection 模式的选中值；undefined = standalone 模式。 */
  value?: string[];
  /** collection 模式变化回调（toggledValue 供 pending Spinner 定位）。 */
  onChange?: (values: string[], toggledValue?: string) => void;
  isDisabled: boolean;
  hasDisabledMessage?: boolean;
  disabledMessageID?: string;
  isReadOnly: boolean;
  isInvalid?: boolean;
  loadingValues?: ReadonlyArray<string>;
  requiredGroup?: RequiredGroup;
}

export const CheckboxListContext = createLayerScopedContext<ComputedRef<CheckboxListContextValue | null> | null>(
  'CheckboxListContext',
  1,
  null,
);

export function provideCheckboxListContext(
  value: ComputedRef<CheckboxListContextValue>,
): void {
  provide(CheckboxListContext, value);
}

/** 返回注入的 computed（保持响应式；调用方在 computed / 模板里读 `.value`）。 */
export function useCheckboxListContext(): ComputedRef<CheckboxListContextValue | null> | null {
  return inject(CheckboxListContext, null);
}

/** 内部 List 上下文（官方 `ListContext` 的最小等价物：密度 / 分隔线）。 */
export interface ListContextValue {
  density: CheckboxListDensity;
  hasDividers: boolean;
  /** 官方 listStyle 默认 'none'。 */
  listStyle: string;
}

export const CheckboxListListContext: InjectionKey<
  ComputedRef<ListContextValue>
> = Symbol('CheckboxListListContext');

export function provideCheckboxListListContext(
  value: ComputedRef<ListContextValue>,
): void {
  provide(CheckboxListListContext, value);
}

/** 返回注入的 computed（保持响应式）。 */
export function useCheckboxListListContext(): ComputedRef<ListContextValue> | null {
  return inject(CheckboxListListContext, null);
}

/** 官方 `ItemDescriptionContext` 的最小等价物（行为 Item 提供描述 id）。 */
export const CheckboxListItemDescriptionContext: InjectionKey<
  ComputedRef<string | null>
> = Symbol('CheckboxListItemDescriptionContext');

export function provideCheckboxListItemDescription(
  value: ComputedRef<string | null>,
): void {
  provide(CheckboxListItemDescriptionContext, value);
}

export function useCheckboxListItemDescription(): string | null {
  return inject(CheckboxListItemDescriptionContext, null)?.value ?? null;
}

/** 组状态类型投影（供组件内使用）。 */
export interface CheckboxListInputStatus {
  type: InputStatusType;
  message?: string;
}
