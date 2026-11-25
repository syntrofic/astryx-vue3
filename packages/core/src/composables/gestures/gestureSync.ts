// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 `src/gestures/gestureSync.ts`（63 行）的
// Vue 等价物：React 的 ref/Effect 机制换成模块级计数 + scope 销毁。

/**
 * @file gestureSync.ts
 * @input Module state and the current effect scope
 * @output Exports syncingGestures, isSyncingGestures and useIsUnmountedRef
 * @position Internal helpers shared by useGestureRecognizer and (later)
 *   usePressTracker, so each composable imports only what it uses
 *
 * While a composable syncs a recognizer from a watcher (an `isEnabled` sync,
 * or the detach of a replaced node that cancels a gesture in flight), no
 * listener calls its caller's callback: the recognizer it stops is cancelled
 * silently, and what that stop unblocks resolves in the arena's next pass, a
 * microtask later.
 */

import {getCurrentScope, onScopeDispose} from 'vue';
import {sharedState} from '../../utils/sharedRealm';

// 与官方 `gestures/gesture-sync/state` v1 逐字符一致的注册键：一份页面上
// 每份 Core 拷贝共享同一个同步深度（一份拷贝的 effect 内取消同样压住
// 另一份拷贝的回调）。
const sync = sharedState('gestures/gesture-sync/state', 1, () => ({
  syncingDepth: 0,
}));

/** Runs `body` as a gesture sync (see `syncingDepth`). */
export function syncingGestures<T>(body: () => T): T {
  sync.syncingDepth += 1;
  try {
    return body();
  } finally {
    sync.syncingDepth -= 1;
  }
}

/** True while any gesture composable's sync runs. */
export function isSyncingGestures(): boolean {
  return sync.syncingDepth > 0;
}

/**
 * A flag that turns true when the component unmounts, before the cleanups of
 * the composables declared after it run, so nothing reports from those
 * cleanups. Read `.current` as React's ref does.
 */
export function useIsUnmountedRef(): {readonly current: boolean} {
  if (getCurrentScope() == null) {
    return {current: false};
  }
  let unmounted = false;
  onScopeDispose(() => {
    unmounted = true;
  });
  return {
    get current() {
      return unmounted;
    },
  };
}
