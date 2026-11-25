// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useCommittedRef.ts
//   （re-export: src/internal/committed-ref.ts）

/**
 * @file useCommittedRef.ts
 * @output useCommittedRef / useCommittedRefInto / CommittedRef
 * @position 事件/手势回调里需要读「最近一次提交渲染」的值，又不想因为依赖变化
 *   重新绑定监听器时的稳定容器。
 *
 * 官方语义：ref 对象在组件生命周期内不变，`current` 是最后一次已提交渲染的值；
 * 只在事件/手势回调里读，渲染期间不读。选择「订阅什么资源」的值应进 effect
 * 依赖，而不是 committed ref。
 *
 * 语义差异（Vue ↔ React）：
 * - 官方用 `useInsertionEffect`（在 layout effects 之前、DOM ref 挂载之前写）。
 *   Vue 没有等价阶段；这里用 `watch(..., {flush: 'post'})`，在组件重新渲染并
 *   打补丁之后写入。对「回调读取最新值」的用途等价；但若在某次 prop 变更的
 *   同一个 tick 内、子组件更新前读取，Vue 版读到的是本次渲染已提交后的值
 *   （watch 在 patch 完成后执行），与官方「上次提交」一致。
 * - 返回稳定的只读 Vue ref。`.value` 和 `.current` 读取同一个已提交值。
 */

import {
  computed,
  isRef,
  shallowRef,
  toValue,
  watch,
  watchPostEffect,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue';

/**
 * 返回一个内容为「最近一次已提交渲染的值」的只读 ref。
 *
 * 初始值就是当前渲染读到的值；之后随 `value` 变化在 post-flush 更新。
 * 读规则与官方一致：只在事件/手势回调里读，不在 render/setup 中当资源键使用。
 */
export function useCommittedRef<T>(
  value: MaybeRefOrGetter<T>,
): Readonly<Ref<T>> & CommittedRef<T> {
  const committed = shallowRef({value: toValue(value)});
  watch(
    () => toValue(value),
    next => {
      committed.value = {value: next};
    },
    {flush: 'post'},
  );
  const current = computed(() => committed.value.value);
  return Object.defineProperty(current, 'current', {
    get: () => current.value,
  }) as unknown as Readonly<Ref<T>> & CommittedRef<T>;
}

/**
 * 把每次已提交渲染的 `value` 写入调用方自己创建的 ref（官方同名接口）。
 *
 * 使用场景与官方相同：读取该 ref 的回调在组件里出现得比 `value` 早时，先建
 * ref，再在值存在的位置调用本函数。读规则同上。
 */
export function useCommittedRefInto<T>(
  target: Ref<T> | {current: T},
  value: MaybeRefOrGetter<T>,
): void {
  if (isRef<T>(target)) {
    target.value = toValue(value);
    watch(() => toValue(value), next => { target.value = next; }, {flush: 'post'});
    return;
  }
  watchPostEffect(() => { target.current = toValue(value); });
}

/**
 * 兼容官方 `{current: T}` 读法的适配器：把 committed ref 包成 getter 对象，
 * 便于从 React 组件逐行搬运 `ref.current` 代码。
 */
export interface CommittedRef<T> {
  readonly current: T;
}

/** 由 `useCommittedRef` 结果创建 `{current}` 只读视图（仅供机械移植期使用）。 */
export function asCommittedRef<T>(committed: Readonly<Ref<T>>): CommittedRef<T> {
  return {
    get current(): T {
      return committed.value;
    },
  };
}
