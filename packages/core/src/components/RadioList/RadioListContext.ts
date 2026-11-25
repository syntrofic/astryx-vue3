// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/RadioList/RadioList.tsx（context 部分）

/**
 * @file RadioListContext.ts
 * @input RadioList 的组状态（name / value / onChange / isDisabled / isRequired / size / status）
 * @output RadioListContext（InjectionKey）、RadioListContextValue 类型、provide/use 助手
 * @position 组与项之间的上下文；Vue 版用 provide/inject 替代官方 React Context。
 *   官方 `createLayerScopedContext(..., 1, null)` 的「Layer 边界重置」语义未移植
 *   （Layer 未移植），当前为普通注入、默认 null；见 docs/parity/RadioList.md。
 */

import {createLayerScopedContext} from '../Layer/layerScopedContext';
import {computed, inject, provide, type ComputedRef} from 'vue';
import type {InputStatusType} from '../Field/types';

/** 官方 `RadioListContextValue`。 */
export interface RadioListContextValue {
  /** 组内所有 radio 共享的 `name`（未传 htmlName 时为内部 useId）。 */
  name: string;
  /** 当前选中值。 */
  value: string;
  /** 选中值变化回调。 */
  onChange: (value: string) => void;
  /** 整组禁用。 */
  isDisabled: boolean;
  /** 整组禁用且提供 disabledMessage 时，radio 保持可聚焦（aria-disabled）。 */
  hasDisabledMessage: boolean;
  /** 整组必填（原生 required 绑到每个 radio）。 */
  isRequired: boolean;
  /** 尺寸（sm / md）。 */
  size: 'sm' | 'md';
  /** 组状态（错误时每个 radio aria-invalid）。 */
  status?: {type: InputStatusType; message?: string};
}

/**
 * 官方 `RadioListContext`（Vue 等价物：InjectionKey）。
 * 注入一个 `computed`，保证组值 / 禁用状态变化时子项响应式更新。
 */
export const RadioListContext = createLayerScopedContext<ComputedRef<RadioListContextValue | null> | null>(
  'RadioListContext',
  1,
  null,
);

/** 供 RadioList 使用：向后代提供组上下文。 */
export function provideRadioListContext(
  value: ComputedRef<RadioListContextValue>,
): void {
  provide(RadioListContext, value);
}

/**
 * 供 RadioListItem 使用：读取最近的组上下文（无则 null，与官方默认值一致）。
 * 返回注入的 computed（保持响应式；调用方在 computed / 模板里读 `.value`）。
 */
export function useRadioListContext(): ComputedRef<RadioListContextValue | null> | null {
  return inject(RadioListContext, null);
}

/** 官方 `RadioListReasonContext`（disabledMessage 的 id；未移植 Tooltip 时为 undefined）。 */
export const RadioListReasonContext = createLayerScopedContext<string | ComputedRef<string | undefined> | undefined>(
  'RadioListReasonContext',
  1,
  undefined,
);

export function provideRadioListReason(id: string | ComputedRef<string | undefined> | undefined): void {
  provide(RadioListReasonContext, id);
}

export function useRadioListReason(): string | undefined {
  return useRadioListReasonRef().value;
}

export function useRadioListReasonRef(): ComputedRef<string | undefined> {
  const id = inject(RadioListReasonContext, undefined);
  return computed(() => typeof id === 'string' ? id : id?.value);
}
