// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/mergeRefs.ts +
//   src/hooks/useMergedRefs.ts

/**
 * @file useMergedRefs.ts
 * @output mergeRefs / useMergedRefs / VueRef
 * @position 一个元素需要同时接收多个 ref（外部 ref + 内部 ref + 模态 ref）时使用。
 *
 * 官方来源：`src/hooks/useMergedRefs.ts`（useMemo 包 mergeRefs，最多 6 个 ref）
 * 与 `src/utils/mergeRefs.ts`（真正实现）。
 *
 * 语义差异（Vue ↔ React）：
 * - Vue 在解绑时用 `null` 调用函数式 ref。合并后的 ref 用这一通知运行
 *   callback 返回的 cleanup，同时也向手动调用者返回同一个清理函数。
 * - 接受的 ref 形状：可写的 Vue `Ref<T | null>`、
 *   函数式 ref `(value) => void`、React 风格的 `{current}` 可变对象，
 *   以及 `null`/`undefined`。Vue `Ref` 写 `.value`，`{current}` 写 `.current`。
 * - `useMergedRefs` 在 Vue setup 中只调用一次，返回的函数身份天然稳定，
 *   不需要 useMemo 等价物。
 */

import {getCurrentScope, isRef, onMounted, onScopeDispose, watch, type ComponentPublicInstance, type Ref} from 'vue';

/** 可被合并的 ref：Vue ref / 函数式 ref / React 风格可变对象 / 空。 */
export type VueRef<T> =
  | Ref<T | null>
  | ((value: T | null) => unknown)
  | {current: T | null}
  | null
  | undefined;

/**
 * 合并后的函数式 ref 接受的值。模板 `:ref` 可能传入 Element 或组件实例，
 * 因此参数放宽为超集，使其可直接赋值给 Vue 的 `VNodeRef`；`T` 上的写入仍按
 * 调用方声明的 ref 类型收窄。
 */
export type MergedRefValue<T> =
  | T
  | Element
  | ComponentPublicInstance
  | null;

/**
 * 把多个 ref 合并成一个函数式 ref，按参数顺序依次写入。
 *
 * 回调自己提供清理函数时，解绑时执行该函数。否则给回调传入 `null`，
 * 或将对象 ref 清空。
 */
export function mergeRefs<T>(
  ...refs: VueRef<T>[]
): (value: MergedRefValue<T>) => (() => void) | undefined {
  let current: MergedRefValue<T> | undefined;
  let detach: (() => void) | undefined;

  return value => {
    if (value === current) return detach;

    const hadAttachment = detach !== undefined;
    detach?.();
    current = value;
    if (value === null && hadAttachment) return;

    const cleanups: (() => void)[] = [];
    for (const ref of refs) {
      if (ref == null) continue;
      if (typeof ref === 'function') {
        const cleanup = ref(value as T | null);
        if (value !== null) {
          cleanups.push(typeof cleanup === 'function' ? () => cleanup() : () => ref(null));
        }
      } else if (isRef(ref)) {
        ref.value = value as T | null;
        if (value !== null) cleanups.push(() => { ref.value = null; });
      } else {
        ref.current = value as T | null;
        if (value !== null) cleanups.push(() => { ref.current = null; });
      }
    }

    if (cleanups.length === 0) return;
    const cleanupAttachment = () => {
      if (detach !== cleanupAttachment) return;
      detach = undefined;
      current = null;
      for (const cleanup of cleanups) cleanup();
    };
    detach = cleanupAttachment;
    return cleanupAttachment;
  };
}

/**
 * 组合最多 6 个 ref 为一个函数式 ref（官方 `useMergedRefs` 的同义接口）。
 *
 * @example
 * ```ts
 * const inputRef = shallowRef<HTMLInputElement | null>(null);
 * const merged = useMergedRefs(inputRef, props.inputRef);
 * // <input :ref="merged" />
 * ```
 */
export function useMergedRefs<T>(
  refA?: VueRef<T>,
  refB?: VueRef<T>,
  refC?: VueRef<T>,
  refD?: VueRef<T>,
  refE?: VueRef<T>,
  refF?: VueRef<T>,
): (value: MergedRefValue<T>) => (() => void) | undefined {
  const assign = mergeRefs(refA, refB, refC, refD, refE, refF);
  if (!getCurrentScope()) return assign;

  let release: (() => void) | undefined;
  onScopeDispose(() => release?.());
  return value => {
    release = assign(value);
    return release;
  };
}

/** Publish an imperative handle after mount and clear it when the target changes or unmounts. */
export function useImperativeHandle<T>(getTarget: () => VueRef<T>, handle: T): void {
  onMounted(() => {
    watch(getTarget, (target, _previous, onCleanup) => {
      if (target == null) return;
      const assign = mergeRefs(target);
      assign(handle);
      onCleanup(() => assign(null));
    }, {immediate: true, flush: 'post'});
  });
}

/** Publish the current native element and release it when either side changes. */
export function useElementRef<T extends Element>(
  getElement: () => T | null | undefined,
  getTarget: () => VueRef<T>,
): void {
  watch([getElement, getTarget], ([element, target], _, onCleanup) => {
    if (!element || !target) return;
    const release = mergeRefs(target)(element);
    if (release) onCleanup(release);
  }, {flush: 'post'});
}
