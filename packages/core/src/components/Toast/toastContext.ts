// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Toast/ToastContext.ts
//           + src/Layer/toastHost.tsx（ToastContext / createToastQueue 的 Vue 等价物）

/**
 * @file toastContext.ts
 * @input ToastViewport / 兜底视口的 toast 上下文
 * @output `TOAST_CONTEXT_KEY`、`useToastContext`、`ToastQueue` 类型
 * @position Toast 私有上下文。官方把 ToastContext 放在 Layer/toastHost.tsx，
 *   让 LayerProvider 不 import Toast 也能提供它；Viewport、LayerProvider 与插件共用队列。
 *
 * 语义（与官方 toastHost.tsx 一致的部分）：
 * - 上下文为 null 时 `useToast()` 挂兜底视口（官方 fallback React root）；
 * - 队列在视口就绪前暂存 toast（`createToastQueue`），先到的 toast 按顺序展示；
 * - uniqueID 冲突规则（overwrite / ignore）在队列与视口里共用
 *   `findToastNamesake`（见 toastStore.ts）。
 *
 * Vue 差异：Vue 的 app.mount 是同步的，兜底视口在首次 showToast 时同步挂载，
 * 因此队列的「等待窗口」通常为零；保留队列是为了插件/视口晚挂载的语义一致。
 */

import {inject, provide} from 'vue';
import type {InjectionKey} from 'vue';
import type {ToastContextValue, ToastEntry} from './Toast.types';

export type {ToastContextValue, ToastEntry} from './Toast.types';

/** Toast 上下文的注入 key（官方 `ToastContext`）。 */
export const TOAST_CONTEXT_KEY: InjectionKey<ToastContextValue> = Symbol(
  'astryx-toast-context',
);

/** 读取最近的 toast 上下文；没有 provider 时返回 null（官方 use(ToastContext)）。 */
export function useToastContext(): ToastContextValue | null {
  return inject(TOAST_CONTEXT_KEY, null);
}

/** 向子树提供 toast 上下文（官方 ToastContext value）。 */
export function provideToastContext(context: ToastContextValue): void {
  provide(TOAST_CONTEXT_KEY, context);
}

/**
 * A toast context that holds toasts until a viewport's own context takes
 * them. LayerProvider's outlet and useToast's fallback root each use one.
 */
export interface ToastQueue {
  /** The context to provide. It forwards to the viewport once one connects. */
  readonly context: ToastContextValue;
  /** Connects the viewport's context, or disconnects it with null. */
  connect: (viewport: ToastContextValue | null) => void;
}

/**
 * Finds the toast a new one meets by uniqueID, and whether the new one is
 * dropped. An empty uniqueID names no toast. With a namesake held, an ignored
 * toast is dropped and an overwrite takes its place.
 */
export function findToastNamesake<T extends ToastEntry>(
  held: ReadonlyArray<T>,
  entry: ToastEntry,
): {namesake: T | undefined; isDropped: boolean} {
  const {uniqueID, collisionBehavior = 'overwrite'} = entry.options;
  const namesake = uniqueID
    ? held.find(candidate => candidate.options.uniqueID === uniqueID)
    : undefined;
  return {
    namesake,
    isDropped: namesake != null && collisionBehavior === 'ignore',
  };
}

export function createToastQueue(): ToastQueue {
  let viewport: ToastContextValue | null = null;
  let waiting: ToastEntry[] = [];
  return {
    context: {
      addToast: entry => {
        if (viewport != null) {
          viewport.addToast(entry);
          return;
        }
        // A waiting toast meets a namesake as the viewport's toasts do.
        const {namesake, isDropped} = findToastNamesake(waiting, entry);
        if (isDropped) {
          return;
        }
        waiting =
          namesake == null
            ? [...waiting, entry]
            : waiting.map(candidate =>
                candidate === namesake ? entry : candidate,
              );
      },
      removeToast: (id, reason) => {
        if (viewport != null) {
          viewport.removeToast(id, reason);
          return;
        }
        const entry = waiting.find(candidate => candidate.id === id);
        if (entry == null) {
          return;
        }
        waiting = waiting.filter(candidate => candidate !== entry);
        // A toast dismissed while it waits still reports its hide, as the
        // viewport reports one for a toast that has not rendered yet.
        entry.options.onHide?.(reason);
      },
      findByUniqueID: uniqueID =>
        viewport == null
          ? waiting.find(entry => entry.options.uniqueID === uniqueID)
          : viewport.findByUniqueID(uniqueID),
    },
    connect: next => {
      viewport = next;
      if (next == null) {
        return;
      }
      const entries = waiting;
      waiting = [];
      for (const entry of entries) {
        next.addToast(entry);
      }
    },
  };
}
