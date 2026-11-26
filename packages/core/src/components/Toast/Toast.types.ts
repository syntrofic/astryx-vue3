// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Toast/types.ts + Toast.tsx（props 面）
//           + src/Toast/ToastViewport.tsx（ToastViewportProps）

/**
 * @file Toast.types.ts
 * @input 官方 Toast/types.ts、ToastProps、ToastViewportProps
 * @output Toast 系统的公共类型：ToastOptions / ShowToastFn / ToastContentRenderFn
 *   / ToastProps / ToastViewportProps / ToastContextValue（内部）
 * @position Toast 模块的类型面；与官方 .d.ts 同名同义（ReactNode → Vue 可渲染内容）。
 *
 * 与官方类型的唯一差异是「React 机制 → Vue 机制」的投影：
 * - `ReactNode` → {@link ToastContent}（Vue 节点、节点数组或组件；body 也可用默认插槽）；
 * - `onDismiss` 回调 → `emit('dismiss', reason)`（契约 §4 / ADR-5）；
 * - 视口用 `default` 插槽代替 `children`；
 * - `ToastSurfaceProps`（announce / timerKey / …）是 ToastViewport →
 *   ToastSurface 的内部接线；与官方一致，它们不在公开的 `ToastProps` 上，
 *   也不从 index.ts 导出。
 */

import type {Component, ComputedRef, VNodeChild} from 'vue';
import type {ThemeContextValue} from '../../theme/useTheme';
import type {AnnounceFn} from '../../composables';
import type {LayerInset} from '../Layer';

/** Toast status type. Controls color scheme. */
export type ToastType = 'info' | 'error';

/** Position for the toast stack relative to the viewport. */
export type ToastPosition = 'topEnd' | 'topStart' | 'bottomEnd' | 'bottomStart';

/** Behavior when a toast with the same uniqueID already exists. */
export type ToastCollisionBehavior = 'overwrite' | 'ignore';

/** Reason why a toast was dismissed. */
export type ToastDismissReason = 'auto' | 'manual';

/**
 * 可渲染内容（官方 `ReactNode` 的 Vue 投影）。
 * 接受 Vue 节点、嵌套节点数组或组件；
 * `null` / `undefined` / boolean 不渲染。
 */
export type ToastContent = VNodeChild | Component;

/** Options for showing a toast. */
export interface ToastOptions {
  /** Primary message content. */
  body: ToastContent;
  /**
   * Toast type controlling color.
   * @default 'info'
   */
  type?: ToastType;
  /**
   * Whether the toast auto-dismisses.
   * Defaults to true for info, false for error.
   */
  isAutoHide?: boolean;
  /**
   * Duration in ms before auto-dismiss.
   * @default 5000
   */
  autoHideDuration?: number;
  /** Content rendered at the end of the toast (trailing slot). */
  endContent?: ToastContent;
  /**
   * Replaces the content of this toast's card with your own layout.
   *
   * Astryx keeps the card and its auto-hide behavior (inside a
   * `ToastViewport` the viewport announces the toast, over a modal too, and
   * the card itself is not a live region), then hands the renderer this
   * toast's content, resolved settings and `dismiss` callback. The renderer
   * owns every control inside its layout; call `dismiss` from the control that
   * should close the toast. Astryx does not inject a fallback control into
   * custom content.
   */
  renderContent?: ToastContentRenderFn;

  /** Unique identifier for deduplication. */
  uniqueID?: string;
  /**
   * Behavior when a toast with matching uniqueID already exists.
   * @default 'overwrite'
   */
  collisionBehavior?: ToastCollisionBehavior;
  /** Callback fired when the toast is removed. */
  onHide?: (reason: ToastDismissReason) => void;
}

/** Function to programmatically dismiss a toast. */
export type ToastDismissFn = () => void;

/** Values passed to a custom toast content renderer. */
export interface ToastContentRenderProps {
  /** Primary message content, as passed to `showToast`. */
  body: ToastContent;
  /** Trailing content, as passed to `showToast`. Place it in your layout. */
  endContent?: ToastContent;
  /** Resolved toast type — `'error'` also makes the live region assertive. */
  type: ToastType;
  /** Whether this toast will dismiss itself. */
  isAutoHide: boolean;
  /** Milliseconds until auto-dismiss, when `isAutoHide`. */
  autoHideDuration: number;
  /**
   * Dismisses this toast with reason `'manual'`. Pass it through any nested
   * components that need to close the toast.
   */
  dismiss: ToastDismissFn;
}

/**
 * Renders the content of one toast inside Astryx's card — see
 * `ToastOptions.renderContent`.
 */
export type ToastContentRenderFn = (
  toast: ToastContentRenderProps,
) => ToastContent;

/** Function returned by useToast to show toasts. */
export type ShowToastFn = (options: ToastOptions) => ToastDismissFn;

/** Internal toast state with ID and metadata. */
export interface ToastEntry {
  id: string;
  options: ToastOptions;
  createdAt: number;
  callerTheme?: ComputedRef<ThemeContextValue | null>;
  /**
   * The row's identity in the stack. A uniqueID overwrite keeps the replaced
   * toast's, so the card updates in place and focus inside it stays.
   */
  rowKey?: string;
}

/**
 * 内联 Toast 卡片的 props（官方 `ToastProps`）。
 *
 * 行为回调 `onDismiss(reason)` → 事件 `dismiss(reason)`。
 */
export interface ToastProps {
  type: ToastType;
  body: ToastContent;
  endContent?: ToastContent;
  isAutoHide: boolean;
  autoHideDuration: number;
  /** Reports whether the toast was dismissed automatically or manually. */
  onDismiss?: (reason: ToastDismissReason) => void;
  isExiting?: boolean;
  /**
   * Replaces the content of this toast's card with your own layout. Direct
   * `Toast` renders use the same contract as `ToastOptions.renderContent`.
   */
  renderContent?: ToastContentRenderFn;
}

/**
 * `ToastSurface` 的 props（官方 Toast.tsx 里未导出的 `ToastSurfaceProps`）。
 *
 * 与官方一致：这些入口只属于 ToastViewport → ToastSurface 的内部接线，
 * 公开 `Toast`（`ToastProps`）不暴露它们；`gestureDirection` 在官方 `Toast`
 * 包装层恒为 1，视口里按 isReversed 传 1 | -1。
 */
export interface ToastSurfaceProps extends ToastProps {
  /** The viewport's modal-aware announcement channel. */
  announce?: AnnounceFn;
  /**
   * Changes when a uniqueID overwrite updates this card in place: the new
   * toast's auto-hide timer starts over.
   */
  timerKey?: string;
  /** Read the body after render when its text comes from a child component. */
  isRenderedBodyAnnouncement?: boolean;
  /**
   * True once the toast's row has started to open. The card then has no
   * starting style, so a move between modal outlets starts no transition.
   */
  hasEntryStarted?: boolean;
  /**
   * 滑动关闭方向：1 = 向下（底部视口），-1 = 向上（顶部视口）。
   * 官方 `Toast` 恒为 1，由视口按 isReversed 传入。
   */
  gestureDirection: 1 | -1;
}

/** `ToastViewport` 的 props（官方同名 interface）。 */
export interface ToastViewportProps {
  /** @default 'bottomEnd' */
  position?: ToastPosition;
  /** Maximum number of visible toasts. @default 5 */
  maxVisible?: number;
  /** 逐边覆盖视口 inset；数字 = px。 */
  inset?: {top?: number; bottom?: number; start?: number; end?: number};
  /**
   * The app-declared viewport inset from LayerProvider.
   * The viewport sits at it on each edge unless `inset` overrides that edge.
   */
  layerInset?: LayerInset;
  /**
   * Promote viewport to CSS top layer via popover="manual". Vue 版同样用
   * `popover="manual"` + Teleport 到 app 内的宿主元素（保留主题继承）。
   * @default true
   */
  isTopLayer?: boolean;
}

/**
 * 内部 toast 上下文（官方 `ToastContextValue`，来自 Layer/toastHost）。
 * Vue 版由 `ToastViewport` / 兜底视口 provide；`useToast()` inject。
 */
export interface ToastContextValue {
  /** Add a toast. */
  addToast: (entry: ToastEntry) => void;
  /** Remove a toast by ID with a reason. */
  removeToast: (id: string, reason: ToastDismissReason) => void;
  /** Find a toast by uniqueID. */
  findByUniqueID: (uniqueID: string) => ToastEntry | undefined;
}
