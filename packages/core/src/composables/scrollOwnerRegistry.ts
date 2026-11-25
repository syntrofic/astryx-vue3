// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/scrollOwnerRegistry.ts（54 行）。

/**
 * @file scrollOwnerRegistry.ts
 * @input 已由 `useScrollableArea` 测量的 viewport 元素 + 其逻辑轴状态
 * @output 供 Sticky / 窗口化等消费者查询「最近的滚动所有者」的私有 DOM 注册表
 * @position 共享滚动所有者注册表；`useScrollableArea` 写入，未来 Sticky 消费者读取。
 *
 * 与官方逐行一致（`registerScrollOwner` / `unregisterScrollOwner` /
 * `getRegisteredScrollOwnerState` / `findNearestScrollOwner`）。
 *
 * 与官方差异：官方用 `sharedRealm` 的共享 WeakMap，让同页多份 Core 副本看到彼此的
 * 滚动区域；Vue 版是模块级 WeakMap（单份 `@syntrofic/core` 行为一致，
 * 登记于 docs/parity/composables.md）。
 */

/** 单条逻辑轴的注册状态。 */
export interface RegisteredScrollAxisState {
  isScrollable: boolean;
  atStart: boolean;
  atEnd: boolean;
}

/** 每个滚动所有者注册的逻辑轴状态。 */
export interface RegisteredScrollOwnerState {
  inline: RegisteredScrollAxisState;
  block: RegisteredScrollAxisState;
}

const owners = new WeakMap<HTMLElement, RegisteredScrollOwnerState>();

export function registerScrollOwner(
  element: HTMLElement,
  state: RegisteredScrollOwnerState,
): void {
  owners.set(element, state);
}

export function unregisterScrollOwner(element: HTMLElement): void {
  owners.delete(element);
}

export function getRegisteredScrollOwnerState(
  element: HTMLElement,
): RegisteredScrollOwnerState | undefined {
  return owners.get(element);
}

/** 从 `element` 向上找到最近的、在 `axis` 上可滚动的已注册所有者。 */
export function findNearestScrollOwner(
  element: Element,
  axis: 'inline' | 'block',
): HTMLElement | null {
  let candidate = element.parentElement;
  while (candidate != null) {
    if (owners.get(candidate)?.[axis].isScrollable === true) {
      return candidate;
    }
    candidate = candidate.parentElement;
  }
  return null;
}
