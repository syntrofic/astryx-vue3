// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/sharedMutationObserver.ts（164 行）

/**
 * @file sharedMutationObserver.ts
 * @input MutationObserver API
 * @output `observeMutations`（同一组 options 共享一个 observer）、
 *   `observeContent`（文本 + 子节点变化的 shorthand）、`flushMutations`
 * @position 内部工具；`hitArea.ts` 用它维护页面交互元素表与「父级内容稳定」
 *   计时。与 `sharedResizeObserver` 同类：一个 options 组合只建一个 observer，
 *   重复的 cell/row/region 不会各建一个。
 *
 * 官方语义逐条保留：
 * - 同一 `MutationObserverInit`（按语义 key 归一化）共享一个 observer 与一次
 *   `deliver`；每个注册只收到自己元素的记录（subtree 时沿 target 向上找已观察
 *   的根）。
 * - 一个回调每批最多调用一次（同类记录合并）。
 * - 释放只移除本注册；某 observer 最后一个注册释放时 disconnect 并回收。
 * - `flushMutations(options)` 把同一 task 内尚未投递的记录立即投递（官方
 *   `observer.takeRecords()`），供「同一 task 读 DOM 前先看到 mutation」的调用方。
 *
 * 差异：官方额外用 sharedRealm 在同页多份 Core 副本间共享 observer；Vue 版按
 * 仓库既有约定使用模块级单例（单副本行为一致，见 docs/parity/composables.md）。
 */

/**
 * 每批调用一次，records 是到达该注册的记录：target 是它的元素，或（subtree
 * 时）它的后代。只关心「有变化」的调用方可以忽略 records。
 */
export type MutationCallback = (records: ReadonlyArray<MutationRecord>) => void;

const CONTENT_OPTIONS: MutationObserverInit = {
  characterData: true,
  childList: true,
  subtree: true,
};

interface SharedObserver {
  readonly observer: MutationObserver;
  readonly callbacks: Map<Node, Set<MutationCallback>>;
  readonly deliver: (records: MutationRecord[]) => void;
}

/**
 * 一个 options 组合一个 observer：一个 observer 对一个节点只能持有一组
 * options，因此 options 不同的注册不能共享。
 */
const observers = new Map<string, SharedObserver>();

function optionsKey(options: MutationObserverInit): string {
  return JSON.stringify([
    options.attributes === true,
    options.attributeFilter == null
      ? null
      : [...options.attributeFilter].sort(),
    options.attributeOldValue === true,
    options.characterData === true,
    options.childList === true,
    options.subtree === true,
  ]);
}

function createSharedObserver(options: MutationObserverInit): SharedObserver {
  const callbacks = new Map<Node, Set<MutationCallback>>();
  const isSubtree = options.subtree === true;
  const deliver = (records: MutationRecord[]) => {
    // 每个回调每批只调用一次，无论收到多少条记录。subtree 时记录 target 可能是
    // 任意后代，因此向上走到被观察的根；非 subtree 时 target 就是被观察节点。
    const pending = new Map<MutationCallback, MutationRecord[]>();
    for (const record of records) {
      const due = new Set<MutationCallback>();
      if (!isSubtree) {
        callbacks.get(record.target)?.forEach(callback => due.add(callback));
      } else {
        for (
          let node: Node | null = record.target;
          node != null;
          node = node.parentNode
        ) {
          callbacks.get(node)?.forEach(callback => due.add(callback));
        }
      }
      due.forEach(callback => {
        const received = pending.get(callback);
        if (received != null) {
          received.push(record);
        } else {
          pending.set(callback, [record]);
        }
      });
    }
    pending.forEach((received, callback) => callback(received));
  };
  return {observer: new MutationObserver(deliver), callbacks, deliver};
}

/**
 * 对 `element` 上匹配 `options` 的变化调用 `callback`，经同一 options 共享的
 * 唯一 observer。返回只移除本注册的 unsubscribe。
 *
 * MutationObserver 没有 per-target unobserve，因此释放的元素会留在共享 observer
 * 的注册里，直到没有元素剩下；它的记录不匹配任何回调，直接被忽略。最后一个
 * 注册释放时 observer disconnect 并回收。
 */
export function observeMutations(
  element: Node,
  options: MutationObserverInit,
  callback: MutationCallback,
): () => void {
  if (typeof MutationObserver === 'undefined') {
    return () => {};
  }
  const key = optionsKey(options);
  let shared = observers.get(key);
  if (shared == null) {
    shared = createSharedObserver(options);
    observers.set(key, shared);
  }
  const {observer, callbacks} = shared;
  const existing = callbacks.get(element);
  if (existing != null) {
    existing.add(callback);
  } else {
    callbacks.set(element, new Set([callback]));
    observer.observe(element, options);
  }

  let isSubscribed = true;
  return () => {
    if (!isSubscribed) {
      return;
    }
    isSubscribed = false;
    const targetCallbacks = callbacks.get(element);
    targetCallbacks?.delete(callback);
    if (targetCallbacks != null && targetCallbacks.size === 0) {
      callbacks.delete(element);
    }
    if (callbacks.size === 0 && observers.get(key)?.observer === observer) {
      observer.disconnect();
      observers.delete(key);
    }
  };
}

/**
 * 元素的文本或子节点变化（含后代）时调用 `callback`。返回只移除本注册的
 * unsubscribe。
 */
export function observeContent(
  element: Element,
  callback: MutationCallback,
): () => void {
  return observeMutations(element, CONTENT_OPTIONS, callback);
}

/**
 * 立即投递共享 observer 为 `options` 持有但尚未投递的记录。observer 在微任务
 * 里投递 mutation；同一个 task 内的读取先调用它才能看到。
 */
export function flushMutations(options: MutationObserverInit): void {
  const shared = observers.get(optionsKey(options));
  const records = shared?.observer.takeRecords() ?? [];
  if (shared != null && records.length > 0) {
    shared.deliver(records);
  }
}

/** 仅供测试：断开所有共享 observer（官方无此导出，Vue 测试需要干净状态）。 */
export function __resetSharedMutationObserversForTest(): void {
  for (const shared of observers.values()) {
    shared.observer.disconnect();
  }
  observers.clear();
}
