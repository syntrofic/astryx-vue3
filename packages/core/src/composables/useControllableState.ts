// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 组件中的受控/非受控模式
//   （src/Chat/ChatComposer.tsx、src/SideNav/SideNavItem.tsx 等）

/**
 * @file useControllableState.ts
 * @output useControllableState / UseControllableStateOptions /
 *   SetControllableState
 * @position 受控/非受控兼容层。官方 hooks/ 目录**没有**同名 hook：组件各自
 *   内联同一模式，本文件把该模式提炼为一份共享实现（任务允许）。
 *
 * 官方模式（逐条对照）：
 * ```tsx
 * const [internal, setInternal] = useState(defaultValue);
 * const isControlled = controlledValue !== undefined;
 * const current = isControlled ? controlledValue : internal;
 * const update = useCallback(next => {
 *   if (!isControlled) setInternal(next);
 *   onChange?.(next);          // 受控与非受控都通知
 * }, [isControlled, onChange]);
 * ```
 * 即：**`value` 提供即受控**（`null` 是合法值，只有 `undefined` 表示未提供），
 * 受控时组件自己不写内部状态、但依然触发 `onChange`；非受控时先写内部状态
 * 再触发 `onChange`。
 *
 * 语义差异（Vue ↔ React）：
 * - `value`/`defaultValue`/`onChange` 接受 `MaybeRefOrGetter`，受控判定随
 *   `toValue(value)` 动态重算（与 React 每次渲染重算 `isControlled` 一致）。
 * - 返回 `[只读 Ref, setter]` 二元组（对应 useState 的 `[state, setState]`）；
 *   模板自动解包，逻辑代码读 `.value`。
 * - setter 接受函数式更新 `(prev) => next`（React setState 语义）。
 * - 官方组件在「受控 → 非受控」切换这种反模式下的警告没有移植（Vue 版按
 *   当前值判定，不警告）。
 */

import {
  computed,
  readonly,
  shallowRef,
  toValue,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue';

/** {@link useControllableState} 的选项。 */
export interface UseControllableStateOptions<T> {
  /**
   * 受控值。提供（`!== undefined`）即受控；`null` 视为合法受控值。
   */
  value?: MaybeRefOrGetter<T | undefined>;
  /** 非受控时的初始值（官方组件内联的 `useState(defaultValue)`）。 */
  defaultValue: T | (() => T);
  /** 每次状态变更都调用（受控/非受控一致），参数是新值。 */
  onChange?: (value: T) => void;
}

/** 状态更新函数：新值或 `(prev) => next`。 */
export type SetControllableState<T> = (next: T | ((previous: T) => T)) => T;

/**
 * 受控/非受控状态。
 *
 * @example
 * ```ts
 * const [value, setValue] = useControllableState({
 *   value: () => props.value,
 *   defaultValue: '',
 *   onChange: next => emit('update:value', next),
 * });
 * ```
 */
export function useControllableState<T>(
  options: UseControllableStateOptions<T>,
): [Readonly<Ref<T>>, SetControllableState<T>] {
  const initial =
    typeof options.defaultValue === 'function'
      ? (options.defaultValue as () => T)()
      : options.defaultValue;
  const internal = shallowRef<T>(initial);
  const isControlled = computed(() => toValue(options.value) !== undefined);
  const current = computed<T>(() =>
    isControlled.value ? (toValue(options.value) as T) : internal.value,
  );

  const setValue: SetControllableState<T> = next => {
    const resolved =
      typeof next === 'function'
        ? (next as (previous: T) => T)(current.value)
        : next;
    if (!isControlled.value) {
      internal.value = resolved;
    }
    options.onChange?.(resolved);
    return resolved;
  };

  return [readonly(current) as Readonly<Ref<T>>, setValue];
}
