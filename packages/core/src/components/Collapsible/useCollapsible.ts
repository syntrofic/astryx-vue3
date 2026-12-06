// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Collapsible/useCollapsible.ts

/**
 * @file useCollapsible.ts
 * @input Vue inject + ref/computed（官方 useState / use + CollapsibleGroupContext）
 * @output useCollapsible hook（以及 CollapsibleConfig / UseCollapsibleOptions /
 *   UseCollapsibleReturn 的复用入口）
 * @position 可复用的折叠行为状态机 —— Collapsible 共用，官方 index.ts 公开导出。
 *
 * 官方三种模式逐条保留：
 * 1. Group-controlled：在 CollapsibleGroup 内且传了 `value` → 状态由 group 持有；
 * 2. Controlled：`isOpen` 提供 → 父级持有，toggle 只通知 `onOpenChange`；
 * 3. Uncontrolled：内部状态 + 可选 `defaultIsOpen`；`onOpenChange` 只是通知回调，
 *    不改变「非受控」判定。
 *
 * Vue 差异（机制层，ADR-5）：官方每次渲染都读 `options`；Vue 的组合式函数只在
 * setup 调用一次，所以 `isCollapsible` 额外接受 ref / getter（`MaybeRefOrGetter`），
 * 让父组件的 props 变化仍然生效。传普通值（官方形态）行为完全一致。
 */

import {computed, inject, ref, toValue, useId} from 'vue';
import type {Ref} from 'vue';
import type {
  CollapsibleConfig,
  CollapsibleRegionProps,
  CollapsibleTriggerProps,
  UseCollapsibleOptions,
  UseCollapsibleReturn,
} from './Collapsible.types';
import {CollapsibleGroupContext} from './CollapsibleGroupContext';

export type {CollapsibleConfig, CollapsibleRegionProps, CollapsibleTriggerProps, UseCollapsibleOptions, UseCollapsibleReturn};

/** `isCollapsible` 的 Vue 输入形态：官方值，或 ref / getter（保持响应式）。 */
export type CollapsibleInput =
  | boolean
  | CollapsibleConfig
  | Ref<boolean | CollapsibleConfig | undefined>
  | (() => boolean | CollapsibleConfig | undefined);

/**
 * Hook that encapsulates collapsible state management.
 *
 * @example
 * ```
 * const {isEnabled, isOpen, toggle} = useCollapsible({
 *   isCollapsible: true,
 *   value: 'section-1',
 * });
 *
 * // A separate button that opens a region:
 * const details = useCollapsible({isCollapsible: {defaultIsOpen: false}});
 * h(Button, {...details.triggerProps, label: 'Details'});
 * h('div', {...details.regionProps, hidden: !details.isOpen.value}, …);
 * ```
 */
export function useCollapsible(options: UseCollapsibleOptions): UseCollapsibleReturn {
  // Check for CollapsibleGroup context
  const group = inject(CollapsibleGroupContext, null);
  const groupValue = () => toValue(options.value);

  // Parse config: true → empty config, object → as-is, false/undefined → null
  const config = computed<CollapsibleConfig | null>(() => {
    const input = toValue(options.isCollapsible);
    return input === true ? {} : input ? input : null;
  });
  // Internal state for uncontrolled mode（Vue 的 ref 不会把函数当作惰性初值，
  // 这里直接算好初始值，与官方 useState(initializer) 的首次结果一致）。
  function readInitialIsOpen(): boolean {
    if (group != null && groupValue() != null) {
      return true; // group manages this
    }
    const initial = config.value;
    if (initial?.isOpen !== undefined) {
      return initial.isOpen;
    }
    return initial?.defaultIsOpen ?? true;
  }
  const internalIsOpen = ref<boolean>(readInitialIsOpen());

  // Determine open state from the appropriate source
  const isOpen = computed<boolean>(() => {
    const current = config.value;
    const value = groupValue();
    if (group != null && value != null) {
      return group.isOpen(value);
    }
    if (current?.isOpen !== undefined) {
      return current.isOpen;
    }
    return internalIsOpen.value;
  });

  // Toggle handler dispatches to the appropriate controller. Controlled vs
  // uncontrolled is decided by whether `isOpen` was provided — mirroring how
  // `isOpen` is derived above. `onOpenChange` is a notification callback, not a
  // signal of control: an uncontrolled component may still want to observe
  // changes, so it fires in both modes.
  const setIsOpen = (next: boolean): void => {
    const value = groupValue();
    if (group != null && value != null) {
      if (next !== isOpen.value) {
        group.toggle(value);
      }
      return;
    }
    // Uncontrolled: internal state is the source of truth, so update it.
    if (config.value?.isOpen === undefined) {
      internalIsOpen.value = next;
    }
    // Always notify — for both controlled and uncontrolled usage.
    config.value?.onOpenChange?.(next);
  };
  const toggle = (): void => setIsOpen(!isOpen.value);

  // The id stays the same for the hook's life, so `aria-controls` names the
  // region whether or not the region is rendered.
  const regionId = useId() ?? `astryx-collapsible-${++fallbackIdCounter}`;
  const regionProps: CollapsibleRegionProps = {id: regionId};

  return {
    get isEnabled() { return config.value != null; },
    isOpen,
    toggle,
    setIsOpen,
    get triggerProps(): CollapsibleTriggerProps {
      return config.value != null
        ? {onClick: toggle, 'aria-expanded': isOpen.value, 'aria-controls': regionId}
        : {'aria-controls': regionId};
    },
    regionProps,
  };
}

// useId() returns undefined outside a component instance (e.g. effectScope).
let fallbackIdCounter = 0;
