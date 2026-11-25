// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layer/useLayerDismissal.ts + layerStack.ts

/**
 * @file useLayerDismissal.ts
 * @input 层的活跃状态、关闭回调、Escape 行为、容器/触发器读取函数
 * @output useLayerDismissal：加入全库共享的关闭栈；一个 document 只装一个监听器，
 *   每次 Escape / 外部按下只路由给栈顶的已注册层
 * @position Layer 运行时；所有浮层组件共用（Tooltip / HoverCard / Popover /
 *   Overlay / InfoTip 及后续 Dialog / Drawer / BottomSheet / DropdownMenu）。
 *
 * 官方语义（保留）：
 * - 层自己不挂 Escape 监听；栈拥有一份监听器，按「嵌套深度 + 注册顺序 + DOM 包含」
 *   找出目标层，所以一次 Escape 只关一层。已 `defaultPrevented` 的按键让栈退让。
 * - Escape 到达 `block` 行为的层时被吞掉，不再下传（例如禁用 Escape 的 Dialog
 *   下面的层不会关）。
 * - 受控层照常注册并吃下按键，由消费者决定是否真的关闭。
 * - 输入法组合中的 Escape 不关闭（`isTextComposing`）。
 *
 * Vue ↔ React 语义差异（登记在 docs/parity/Layer.md）：
 * - 官方 layerStack 还负责外部按下（outside press）的路由；Vue 版把外部按下合并进
 *   同一个栈。由同一指针在层外按下并抬起时，栈顶层处理关闭。
 * - 官方按 document 分栈（iframe / PiP 窗口）；Vue 版为每个 document 各装一份监听，
 *   条目属于其容器所在的 document。
 * - 官方用 React Context 深度（LayerDepthContext）在 render 阶段已知；Vue 版用
 *   provide/inject 深度，穿过 Teleport 同样成立。
 */

import {onBeforeUnmount, toValue, watchEffect, type MaybeRefOrGetter} from 'vue';
import {containsAlongFlatTree} from '../../composables/flatTree';
import {isDocument, isNode} from '../../composables/nodeType';
import {isImeKeyEvent} from '../../composables/platform';
import {sharedState} from '../../utils/sharedRealm';
import {useLayerDepth} from './layerContext';
import {noteOutsideDismissal} from './outsidePress';
import type {LayerEscapeBehavior} from './Layer.types';

export type {LayerEscapeBehavior};

export interface UseLayerDismissalOptions {
  /** 本层此刻是否参与关闭栈（通常是打开状态）。支持响应式 getter。 */
  isActive: MaybeRefOrGetter<boolean>;
  /** 栈判定本层应答 Escape 时调用。 */
  onDismiss: () => void;
  /** Escape 到达本层时的行为。 @default 'close' */
  escapeBehavior?: MaybeRefOrGetter<LayerEscapeBehavior | undefined>;
  /** 本层容器元素（读取时才算），用于 DOM 嵌套顺序与 document 归属。 */
  getContainer?: () => HTMLElement | null;
  /** 本层是否真的在屏幕上（默认 true）。 */
  isPresent?: () => boolean;
  /** 是否参与关闭栈。 @default true */
  isEnabled?: MaybeRefOrGetter<boolean>;
}

interface LayerDismissalStackOptions extends Omit<UseLayerDismissalOptions, 'onDismiss'> {
  onDismiss: (reason: 'escape' | 'outside-press') => void;
  passesEscapeThrough?: MaybeRefOrGetter<boolean | undefined>;
  getTrigger?: () => Element | null;
  dismissOnOutsidePress?: boolean;
  shouldDismissOutsidePress?: (event: PointerEvent) => boolean;
  depth?: number;
}

export interface UseLayerDismissalReturn {
  /** 浏览器自行发起的关闭请求（cancel / 返回手势）是否应由本层应答。 */
  shouldDismissOnCloseRequest: () => boolean;
}

interface LayerStackEntry {
  token: object;
  depth: number;
  seq: number;
  behavior: LayerEscapeBehavior;
  passesEscapeThrough: boolean;
  getContainer?: () => HTMLElement | null;
  getTrigger?: () => Element | null;
  isPresent?: () => boolean;
  dismissOnOutsidePress: boolean;
  shouldDismissOutsidePress?: (event: PointerEvent) => boolean;
  dismiss: (reason: 'escape' | 'outside-press') => void;
}

const dismissalState = sharedState('layer/vue-dismissal/state', 1, () => ({
  stacks: new Map<Document, LayerStackEntry[]>(),
  composingDocuments: new Set<Document>(),
  listeners: new WeakMap<Document, () => void>(),
  nextSeq: 0,
}));
const {stacks, composingDocuments, listeners} = dismissalState;

function documentOf(entry: LayerStackEntry): Document | null {
  const owner = entry.getContainer?.() ?? entry.getTrigger?.();
  if (owner) {
    return owner.ownerDocument;
  }
  return typeof document === 'undefined' ? null : document;
}

function ensureStack(doc: Document): LayerStackEntry[] {
  let stack = stacks.get(doc);
  if (!stack) {
    stack = [];
    stacks.set(doc, stack);
  }
  return stack;
}

function isPresent(entry: LayerStackEntry): boolean {
  return entry.isPresent?.() ?? true;
}

/** 栈顶条目：先比深度，同深度再比 DOM 包含关系与注册顺序。 */
function topEntry(doc: Document, request?: 'escape'): LayerStackEntry | undefined {
  const stack = stacks.get(doc);
  if (!stack || stack.length === 0) {
    return undefined;
  }
  let best: LayerStackEntry | undefined;
  for (const entry of stack) {
    if (!isPresent(entry) || (request === 'escape' && entry.passesEscapeThrough === true)) continue;
    if (!best) {
      best = entry;
      continue;
    }
    if (entry.depth !== best.depth) {
      if (entry.depth > best.depth) best = entry;
      continue;
    }
    const bestContainer = best.getContainer?.() ?? null;
    const entryContainer = entry.getContainer?.() ?? null;
    if (bestContainer && entryContainer && bestContainer !== entryContainer) {
      if (bestContainer.contains(entryContainer)) {
        best = entry;
        continue;
      }
      if (entryContainer.contains(bestContainer)) {
        continue;
      }
    }
    if (entry.seq > best.seq) best = entry;
  }
  return best;
}

function handleKeyDown(event: KeyboardEvent, doc: Document): void {
  if (event.key !== 'Escape') return;
  const entry = topEntry(doc, 'escape');
  if (!entry) return;
  if (isImeKeyEvent(event)) {
    event.preventDefault();
    return;
  }
  if (event.defaultPrevented) return;
  event.preventDefault();
  if (entry.behavior === 'close') entry.dismiss('escape');
}

/** Resolve Escape from a surface even when propagation stops before document. */
export function dispatchLayerEscapeKeyDown(event: KeyboardEvent): void {
  const target = event.target;
  const owner = isDocument(target) ? target : isNode(target) ? target.ownerDocument : null;
  const doc = owner ?? (typeof document === 'undefined' ? null : document);
  if (doc) handleKeyDown(event, doc);
}

function isInsideEntryTarget(entry: LayerStackEntry, target: EventTarget | null): boolean {
  if (!isNode(target)) return false;
  return containsAlongFlatTree(entry.getContainer?.() ?? null, target)
    || containsAlongFlatTree(entry.getTrigger?.() ?? null, target);
}

function ensureListeners(doc: Document): void {
  if (listeners.has(doc)) return;
  const pending = new Map<number, LayerStackEntry>();

  const keydown = (event: KeyboardEvent) => handleKeyDown(event, doc);
  const compositionstart = () => { composingDocuments.add(doc); };
  const compositionend = () => { composingDocuments.delete(doc); };
  const pointerdown = (event: PointerEvent) => {
    pending.delete(event.pointerId);
    const entry = topEntry(doc);
    if (
      event.defaultPrevented
      || !entry?.dismissOnOutsidePress
      || entry.shouldDismissOutsidePress?.(event) === false
      || isInsideEntryTarget(entry, event.composedPath()[0] ?? event.target)
    ) return;
    pending.set(event.pointerId, entry);
  };
  const pointerup = (event: PointerEvent) => {
    const entry = pending.get(event.pointerId);
    pending.delete(event.pointerId);
    if (
      !entry
      || event.defaultPrevented
      || topEntry(doc) !== entry
      || isInsideEntryTarget(entry, event.composedPath()[0] ?? event.target)
    ) return;
    noteOutsideDismissal(doc);
    entry.dismiss('outside-press');
  };
  const pointercancel = (event: PointerEvent) => {
    pending.delete(event.pointerId);
  };

  doc.addEventListener('keydown', keydown);
  doc.addEventListener('compositionstart', compositionstart, true);
  doc.addEventListener('compositionend', compositionend, true);
  doc.addEventListener('blur', compositionend, true);
  doc.addEventListener('pointerdown', pointerdown, true);
  doc.addEventListener('pointerup', pointerup, true);
  doc.addEventListener('pointercancel', pointercancel, true);
  listeners.set(doc, () => {
    doc.removeEventListener('keydown', keydown);
    doc.removeEventListener('compositionstart', compositionstart, true);
    doc.removeEventListener('compositionend', compositionend, true);
    doc.removeEventListener('blur', compositionend, true);
    compositionend();
    doc.removeEventListener('pointerdown', pointerdown, true);
    doc.removeEventListener('pointerup', pointerup, true);
    doc.removeEventListener('pointercancel', pointercancel, true);
    pending.clear();
  });
}

function removeListenersIfEmpty(doc: Document): void {
  if (stacks.get(doc)?.length) return;
  listeners.get(doc)?.();
  listeners.delete(doc);
  stacks.delete(doc);
}

function registerLayer(entry: LayerStackEntry, doc: Document): () => void {
  const stack = ensureStack(doc);
  stack.push(entry);
  ensureListeners(doc);
  return () => {
    const index = stack.indexOf(entry);
    if (index >= 0) {
      stack.splice(index, 1);
    }
    removeListenersIfEmpty(doc);
  };
}

/**
 * 加入共享关闭栈。活跃期间注册；卸载 / 失活时注销。
 *
 * @example
 * ```ts
 * const {shouldDismissOnCloseRequest} = useLayerDismissal({
 *   isActive: () => props.open,
 *   onDismiss: () => emit('update:open', false),
 * });
 * ```
 */
export function useLayerDismissal(
  options: UseLayerDismissalOptions,
): UseLayerDismissalReturn {
  return useLayerDismissalStack({
    isActive: () => toValue(options.isActive),
    isEnabled: () => toValue(options.isEnabled) ?? true,
    escapeBehavior: () => toValue(options.escapeBehavior),
    getContainer: () => options.getContainer?.() ?? null,
    isPresent: () => options.isPresent?.() ?? true,
    onDismiss: () => options.onDismiss(),
  });
}

export function useLayerDismissalStack(options: LayerDismissalStackOptions): UseLayerDismissalReturn {
  const token = {};
  const inheritedDepth = useLayerDepth();
  let sequence: number | undefined;
  let current: {entry: LayerStackEntry; doc: Document} | undefined;

  const stop = watchEffect(onCleanup => {
    if (!toValue(options.isActive) || !toValue(options.isEnabled ?? true)) {
      sequence = undefined;
      return;
    }
    const entry: LayerStackEntry = {
        token,
        depth: options.depth ?? inheritedDepth,
        seq: (sequence ??= ++dismissalState.nextSeq),
        get behavior() { return toValue(options.escapeBehavior) ?? 'close'; },
        get passesEscapeThrough() { return toValue(options.passesEscapeThrough) === true; },
        getContainer: options.getContainer,
        getTrigger: options.getTrigger,
        isPresent: options.isPresent,
        dismissOnOutsidePress: options.dismissOnOutsidePress === true,
        shouldDismissOutsidePress: options.shouldDismissOutsidePress,
        dismiss: reason => options.onDismiss(reason),
    };
    const doc = documentOf(entry);
    if (!doc) return;
    current = {entry, doc};
    const unregister = registerLayer(entry, doc);
    onCleanup(() => {
      current = undefined;
      unregister();
    });
  });

  onBeforeUnmount(stop);

  return {
    shouldDismissOnCloseRequest: () =>
      current !== undefined && !current.entry.passesEscapeThrough &&
      composingDocuments.size === 0 && topEntry(current.doc, 'escape') === current.entry,
  };
}

/** 测试用：清空所有栈与监听（不导出到包入口）。 */
export function __resetLayerDismissalForTest(): void {
  for (const doc of stacks.keys()) {
    listeners.get(doc)?.();
    listeners.delete(doc);
  }
  stacks.clear();
  composingDocuments.clear();
  dismissalState.nextSeq = 0;
}
