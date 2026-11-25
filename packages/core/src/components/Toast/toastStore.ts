// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Toast/ToastViewport.tsx（视口状态机）
//           + src/Layer/toastHost.tsx（findToastNamesake / ToastQueue 语义）

/**
 * @file toastStore.ts
 * @input `maxVisible` getter
 * @output `createToastStore`（视口状态机 + 无障碍播报 + 焦点交接）、
 *   `generateToastId`、`getFocusableIn`
 * @position Toast 视口的无渲染核心。`ToastViewportHost` / 兜底视口 / 插件
 *   共用一份 store；把 React 的 useState/useRef 批量语义映射成 Vue 的同步 ref。
 *
 * 与官方逐条对齐的行为：
 * - uniqueID 去重（overwrite 原地换行、ignore 丢弃）与保持 rowKey（卡片原地更新、
 *   焦点不丢）；
 * - `maxVisible` 窗口（0 = 全部显示）与「正在退场但被挤出窗口的 toast 立即移除」；
 * - 纯文本 body 在 dispatch 时按 `assertive`（error）/`polite` 播报到共享 live
 *   region（role=alert / role=status，见 useAnnounce）；
 * - 手动关闭时若焦点在卡片内，按「后一个可见 toast → 前一个 → 进入视口前的元素
 *   → 视口容器」的顺序交接焦点（官方 handOffFocus / FR10）。
 *
 * Vue 差异：官方用 toastsRef/renderedToastsRef/pendingEntriesRef 处理并发渲染
 * 的批内时序；Vue 的 ref 更新是同步的，这里直接用最新列表判断，语义等价。
 */

import {computed, nextTick, shallowRef} from 'vue';
import type {ComputedRef, ShallowRef} from 'vue';
import {FOCUSABLE_SELECTOR, useAnnounce} from '../../composables';
import type {AnnounceFn} from '../../composables';
import {announceInModal, enclosingModalDialog} from '../../composables/useAnnounce';
import {moveFocusLeftBehind, noteFocusWithin, type FocusWithin} from '../../utils/focusReturn';
import {findToastNamesake} from './toastContext';
import type {
  ToastContextValue,
  ToastDismissReason,
  ToastEntry,
} from './Toast.types';
import {getContentText} from './toastMedia';

/** 官方 `nextToastId`（React 版用 sharedSequence 跨副本共享；Vue 版模块级计数）。 */
let nextToastId = 1;

/** 官方 `generateToastId()` → `astryx-toast-<n>`。 */
export function generateToastId(): string {
  return `astryx-toast-${nextToastId++}`;
}

/** 测试专用：重置 id 计数。 @internal */
export function __resetToastIdsForTest(): void {
  nextToastId = 1;
}

/** 官方 viewport 的 getFocusable：容器内第一个真正可聚焦的控件。 */
export function getFocusableIn(
  container: HTMLElement | null,
): HTMLElement | null {
  if (container == null) {
    return null;
  }
  const candidates = container.querySelectorAll<HTMLElement>(
    FOCUSABLE_SELECTOR,
  );
  for (const candidate of candidates) {
    if (
      candidate.getAttribute('tabindex') === '-1' ||
      candidate.hasAttribute('disabled') ||
      candidate.getAttribute('aria-disabled') === 'true'
    ) {
      continue;
    }
    return candidate;
  }
  return null;
}

/** 视口 store（内部）。 */
export interface ToastStore {
  /** 已派发、尚在列表中的 toast（含正在退场的）。 */
  readonly toasts: ShallowRef<ToastEntry[]>;
  /** 正在播放退场动画的 toast id。 */
  readonly exitingIds: ShallowRef<ReadonlySet<string>>;
  /** 视口容器元素（焦点查询用，由 ToastStack 写入）。 */
  readonly viewportEl: ShallowRef<HTMLElement | null>;
  readonly topLayerHost: ShallowRef<HTMLElement | null>;
  /** 进入视口前获得焦点的元素（焦点交接的最终回退）。 */
  readonly prevFocus: ShallowRef<HTMLElement | null>;
  /** `toasts.slice(-maxVisible)`；maxVisible=0 时全部显示。 */
  readonly visibleToasts: ComputedRef<ToastEntry[]>;
  readonly hasToasts: ComputedRef<boolean>;
  /** 官方 viewport 的模态感知播报通道。 */
  readonly announce: AnnounceFn;
  /** 提供给子树的上下文（官方 ToastContext value）。 */
  readonly context: ToastContextValue;
  addToast: (entry: ToastEntry) => void;
  removeToast: (id: string, reason: ToastDismissReason) => void;
  handleExited: (id: string) => void;
  findByUniqueID: (uniqueID: string) => ToastEntry | undefined;
  isExiting: (id: string) => boolean;
}

export interface CreateToastStoreOptions {
  /** `maxVisible` 的实时读取（官方 maxVisibleRef）。 */
  getMaxVisible: () => number;
}

export function createToastStore(
  options: CreateToastStoreOptions,
): ToastStore {
  const toasts = shallowRef<ToastEntry[]>([]);
  const exitingIds = shallowRef<ReadonlySet<string>>(new Set());
  const viewportEl = shallowRef<HTMLElement | null>(null);
  const topLayerHost = shallowRef<HTMLElement | null>(null);
  const prevFocus = shallowRef<HTMLElement | null>(null);
  const announceShared = useAnnounce();
  const announce: AnnounceFn = (text, politeness) => {
    const modal = enclosingModalDialog(topLayerHost.value ?? viewportEl.value);
    if (modal) return announceInModal(modal, text, politeness);
    return announceShared(text, politeness);
  };

  // Rendered entries a repeat has replaced: still found by a dismissal that
  // arrives after the swap (official replacedRef)。
  const replaced = new Map<string, ToastEntry>();
  // 焦点交接：待 toast 真正离开列表后再移动焦点。
  let handoff: {
    id: string;
    targetId: string | null;
    note: FocusWithin | null;
  } | null = null;
  let overwriteHandoff: {id: string; note: FocusWithin} | null = null;

  const visibleToasts = computed<ToastEntry[]>(() => {
    const max = options.getMaxVisible();
    return max > 0 ? toasts.value.slice(-max) : toasts.value;
  });

  const hasToasts = computed(() => toasts.value.length > 0);

  const rowFor = (id: string): HTMLElement | null =>
    viewportEl.value?.querySelector<HTMLElement>(
      `[data-toast-id="${id}"]`,
    ) ?? null;

  /**
   * 官方 handOffFocus：目标 toast 内第一个控件 → 其它可见 toast（新旧倒序）
   * → 进入视口前的元素 → 视口容器；仅当焦点确实丢失时移动。
   */
  function handOffFocus(note: FocusWithin | null, targetId: string | null) {
    const el = viewportEl.value;
    const max = options.getMaxVisible();
    const shownIds = toasts.value
      .slice(max > 0 ? -max : 0)
      .map(entry => entry.id)
      .reverse();
    const candidates =
      targetId == null
        ? []
        : [targetId, ...shownIds.filter(id => id !== targetId)];
    let target: HTMLElement | null = null;
    for (const id of candidates) {
      target = getFocusableIn(rowFor(id));
      if (target != null) {
        break;
      }
    }
    const previous = prevFocus.value;
    const isReturning =
      target == null && previous != null && previous.isConnected;
    if (target == null) {
      target = isReturning ? previous : el;
    }
    if (moveFocusLeftBehind(note, target, null, {preventScroll: true}) && isReturning) {
      prevFocus.value = null;
    }
  }

  function runFocusWork() {
    const pendingDismissal = handoff;
    if (
      pendingDismissal != null &&
      !toasts.value.some(entry => entry.id === pendingDismissal.id)
    ) {
      handoff = null;
      handOffFocus(pendingDismissal.note, pendingDismissal.targetId);
    }
    if (overwriteHandoff != null) {
      const pending = overwriteHandoff;
      overwriteHandoff = null;
      handOffFocus(pending.note, pending.id);
    }
  }

  function scheduleFocusWork() {
    if (typeof document === 'undefined') {
      return;
    }
    // 等待 DOM 与本轮渲染都稳定（官方 useLayoutEffect 的提交后语义）。
    void nextTick(() => {
      runFocusWork();
    });
  }

  const addToast = (entry: ToastEntry): void => {
    const {uniqueID} = entry.options;
    // A toast holds its uniqueID until it unmounts, leaving included:
    // an overwrite replaces it in place, and an ignored namesake is dropped.
    const {namesake: overwritten, isDropped} = findToastNamesake(
      toasts.value,
      entry,
    );
    if (isDropped) {
      return;
    }
    // Only text is announced; interactive endContent is reachable via F6.
    const text = getContentText(entry.options.body);
    if (text && entry.options.renderContent == null) {
      // Error toasts map to the assertive region (role="alert"); everything
      // else to the polite region (role="status") — mirrors Toast.vue.
      announce(
        text,
        entry.options.type === 'error' ? 'assertive' : 'polite',
      );
    }
    const committed = toasts.value;
    if (overwritten && committed.includes(overwritten)) {
      replaced.set(overwritten.id, overwritten);
    }
    // An overwrite of a toast that is not leaving keeps its row, so the card
    // updates in place and focus inside it stays.
    const keepsRow =
      overwritten != null && !exitingIds.value.has(overwritten.id);
    const placed: ToastEntry = keepsRow
      ? {
          ...entry,
          rowKey: overwritten.rowKey ?? overwritten.id,
          // Keep the provider boundary stable for focus and the current card.
          callerTheme: entry.callerTheme && overwritten.callerTheme
            ? entry.callerTheme
            : overwritten.callerTheme,
        }
      : entry;
    if (keepsRow) {
      const note = noteFocusWithin(rowFor(overwritten.id));
      if (note != null) {
        overwriteHandoff = {id: placed.id, note};
      }
    }
    const projected = overwritten
      ? committed.map(candidate =>
          candidate === overwritten ? placed : candidate,
        )
      : [...committed, placed];
    // `maxVisible={0}` shows every toast: nothing leaves the window.
    const max = options.getMaxVisible();
    const firstVisible = max > 0 ? projected.length - max : 0;
    const cutIds = new Set(
      projected
        .filter(
          (candidate, index) =>
            index < firstVisible && exitingIds.value.has(candidate.id),
        )
        .map(candidate => candidate.id),
    );
    if (cutIds.size > 0) {
      // Gone from every list, so a later dismissal reports nothing more.
      const nextExiting = new Set(exitingIds.value);
      for (const id of cutIds) {
        nextExiting.delete(id);
      }
      exitingIds.value = nextExiting;
    }
    const base = committed.filter(candidate => !cutIds.has(candidate.id));
    const existingIndex = overwritten ? base.indexOf(overwritten) : -1;
    toasts.value =
      existingIndex >= 0
        ? base.map(candidate =>
            candidate === overwritten ? placed : candidate,
          )
        : [...base, placed];
    scheduleFocusWork();
  };

  const removeToast = (
    id: string,
    reason: ToastDismissReason,
  ): void => {
    // An exiting toast stays until its exit transition ends, so a second
    // dismissal inside that window would re-fire onHide.
    if (exitingIds.value.has(id)) {
      return;
    }
    const entry =
      toasts.value.find(candidate => candidate.id === id) ??
      replaced.get(id);
    if (entry == null) {
      // Already gone: nothing to hide or report.
      return;
    }
    exitingIds.value = new Set([...exitingIds.value, id]);
    entry.options.onHide?.(reason);

    // If focus currently lives inside the toast being dismissed, remember
    // that its removal must hand focus off to a neighbor.
    // A toast an overwrite replaced in place no longer owns its row: the
    // replacement does, so dismissing the replaced toast leaves the row to it.
    const rowKey = entry.rowKey ?? entry.id;
    const isReplacedInPlace =
      !toasts.value.some(candidate => candidate.id === id) &&
      toasts.value.some(candidate => candidate.rowKey === rowKey);
    const dismissedNode = isReplacedInPlace ? null : rowFor(id);
    const note = noteFocusWithin(dismissedNode);
    if (note != null) {
      // Pick the toast to receive focus while the DOM is still intact: the
      // nearest one after it, then before it, that shows once it is gone,
      // else restore.
      const list = toasts.value;
      const {uniqueID} = entry.options;
      const ownIndex = list.findIndex(candidate => candidate.id === id);
      const placeIndex =
        ownIndex >= 0 || uniqueID == null
          ? ownIndex
          : list.findIndex(
              candidate => candidate.options.uniqueID === uniqueID,
            );
      const remaining = list.filter(candidate => candidate.id !== id);
      const max = options.getMaxVisible();
      const shown = new Set(
        max > 0 ? remaining.slice(-max) : remaining,
      );
      const isShown = (candidate: ToastEntry) => shown.has(candidate);
      const replacement =
        ownIndex < 0 ? list[placeIndex] : undefined;
      const next =
        placeIndex < 0
          ? undefined
          : (list.slice(placeIndex + 1).find(isShown) ??
            list
              .slice(0, placeIndex)
              .reverse()
              .find(isShown) ??
            (replacement != null && isShown(replacement)
              ? replacement
              : undefined));
      handoff = {id, targetId: next ? next.id : null, note};
    }

    // A toast this handler has already pushed out of the visible window still
    // has its row now, but loses it when the batch renders.
    const index = toasts.value.findIndex(candidate => candidate.id === id);
    const max = options.getMaxVisible();
    const isPushedOut =
      max > 0 &&
      index >= 0 &&
      index < toasts.value.length - max;
    if (dismissedNode == null || isPushedOut) {
      // No row is mounted for it, or none will be: it leaves the list now.
      const nextExiting = new Set(exitingIds.value);
      nextExiting.delete(id);
      exitingIds.value = nextExiting;
      replaced.delete(id);
      toasts.value = toasts.value.filter(candidate => candidate.id !== id);
      scheduleFocusWork();
      return;
    }
    exitingIds.value = new Set([...exitingIds.value, id]);
    scheduleFocusWork();
  };

  const handleExited = (id: string): void => {
    const nextExiting = new Set(exitingIds.value);
    nextExiting.delete(id);
    exitingIds.value = nextExiting;
    toasts.value = toasts.value.filter(candidate => candidate.id !== id);
    scheduleFocusWork();
  };

  const context: ToastContextValue = {
    addToast,
    removeToast,
    findByUniqueID: (uniqueID: string) =>
      toasts.value.find(
        entry => entry.options.uniqueID === uniqueID,
      ),
  };

  return {
    toasts,
    exitingIds,
    viewportEl,
    topLayerHost,
    prevFocus,
    visibleToasts,
    hasToasts,
    announce,
    context,
    addToast,
    removeToast,
    handleExited,
    findByUniqueID: context.findByUniqueID,
    isExiting: id => exitingIds.value.has(id),
  };
}

/** 官方默认值（ToastViewport position / maxVisible）。 */
export const TOAST_VIEWPORT_DEFAULTS = {
  position: 'bottomEnd',
  maxVisible: 5,
} as const;
