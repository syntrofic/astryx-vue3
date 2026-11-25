// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useDevWarning.ts

/**
 * @file useDevWarning.ts
 * @output useDevWarning / useDevWarningPerMessage
 * @position 组件/逻辑的开发期警告入口。稳定实例 + 提交后警告，不触发重渲染。
 *
 * 官方语义：每个组件实例只是「每个不同消息只警告一次」（`useDevWarning`）或
 * 「每个不同消息各警告一次」（`useDevWarningPerMessage`）；警告发生在提交
 * 之后（effect），条件为 true 才警告。
 *
 * 语义差异（Vue ↔ React）：
 * - `message` 与 `condition` 接受 `MaybeRefOrGetter`（React 每次渲染重新读取
 *   表达式；Vue 只有 getter 才能随 props 变化重新判定）。
 * - 警告时机：`onMounted` 后以及依赖变化后的 post-flush（`watch`），对应
 *   React effect 的「提交后」语义；不随重渲染重复警告（按实例内 key 去重）。
 * - 官方依赖 React Fast Refresh 保存 state 以避免 HMR 重复警告；Vue HMR 会重建
 *   实例，因此 HMR 后可能重复一次警告（开发期噪音，不影响生产）。
 */

import {
  getCurrentInstance,
  onMounted,
  toValue,
  watch,
  type MaybeRefOrGetter,
} from 'vue';
import {createDevWarnings} from './devWarning';

/**
 * 开发期警告：`condition` 为 true 时每个挂载实例只警告一次。
 *
 * @param component - 组件或 hook 名（消息前缀）
 * @param message - 出了什么问题、怎么修
 * @param condition - 是否警告；默认 true
 *
 * @example
 * ```ts
 * useDevWarning(
 *   'Field',
 *   'isOptional and isRequired are mutually exclusive. isOptional takes precedence.',
 *   () => props.isOptional && props.isRequired,
 * );
 * ```
 */
export function useDevWarning(
  component: string,
  message: MaybeRefOrGetter<string>,
  condition: MaybeRefOrGetter<boolean> = true,
): void {
  useWarning(component, message, condition, false);
}

/** 每个不同消息各警告一次。内部使用。 */
export function useDevWarningPerMessage(
  component: string,
  message: MaybeRefOrGetter<string>,
  condition: MaybeRefOrGetter<boolean> = true,
): void {
  useWarning(component, message, condition, true);
}

function useWarning(
  component: string,
  message: MaybeRefOrGetter<string>,
  condition: MaybeRefOrGetter<boolean>,
  isPerMessage: boolean,
): void {
  const warn = createDevWarnings();
  const warnIfNeeded = (): void => {
    if (!toValue(condition)) {
      return;
    }
    const text = toValue(message);
    warn(component, text, isPerMessage ? text : '');
  };
  // 与 React effect 一致：提交后判定一次，之后依赖变化再判定。
  if (getCurrentInstance() == null) {
    // 组件外调用（纯逻辑测试）：立即判定一次。
    warnIfNeeded();
    return;
  }
  onMounted(warnIfNeeded);
  watch(
    [() => toValue(condition), () => toValue(message)] as const,
    warnIfNeeded,
    {flush: 'post'},
  );
}
