// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/BottomSheet/bottomSheetStack.ts 的核心子集：
// host 注册 / 打开顺序排序 / 栈视图（top / covered / depth / scrim 归属）/
// 顶层顺序校正 / 单一 scrim 交接。

/**
 * @file bottomSheetStack.ts
 * @input 同文档内的 BottomSheet host（各自的 `<dialog>`、打开态、模态性）
 * @output 私有的 BottomSheet 栈注册表：打开顺序、每个 host 的栈视图（是否置顶 /
 *   被覆盖 / 后退层级 / 是否拥有 scrim / 是否被 inert），以及顶层顺序校正
 * @position BottomSheet 内部（不公开导出）；官方同名文件 2017 行，含 replace
 *   handoff、按压来源判定、scrim 透明度写入、deferred top-layer 等；Vue 版覆盖
 *   多 sheet 堆叠的主路径（PowerSearch 的三步 sheet 依赖它），其余登记为偏差。
 *
 * 语义（对齐官方注释）：
 * - 每个模态 sheet 保有自己的原生 `<dialog>`；后 showModal 的在上层。浏览器
 *   不知道这些 dialog 属于同一个栈，所以由注册表决定谁是顶层、被覆盖的 sheet
 *   后退多少、谁的 `::backdrop` 是唯一可见的 scrim。
 * - 顺序 = 打开顺序（先打开的在下）。单文档内独立计序。
 * - 顶层顺序是「校正」出来的：若当前 `dialog[open]` 顺序与打开顺序不一致，
 *   从第一个不一致处起的 dialog 先 close 再按顺序 showModal（在提交阶段、绘制
 *   前完成）。
 * - scrim 由最早打开或仍在交接的 sheet 持有。原生顶层的交互归属独立计算。
 *
 * 未移植（登记在 docs/parity/BottomSheet.md）：
 * - 替换过渡的逐阶段编排与全部原生顶层交错；
 * - BottomSheetSwitcher step 的共享 positioner 视觉（Vue Switcher 为已废弃的
 *   最小等价，step 不参与栈视图）。
 */

import {notifyTopLayerEntry} from '../Layer/modalOutlet';
import {containsAlongFlatTree, deepActiveElement, deepActiveElementFor} from '../../composables/flatTree';
import {isElement, isHTMLElement, isModalDialog} from '../../composables/nodeType';
import {returnFocusForLastInput} from '../../utils/focusReturn';

export interface BottomSheetStackView {
  /** 另一个模态 sheet 同时呈现。 */
  readonly isStacked: boolean;
  /** 本 sheet 是置顶的打开 sheet。 */
  readonly isTop: boolean;
  /** 本 sheet 已打开且上方至少有一个打开 sheet。 */
  readonly isCovered: boolean;
  /** 上方的打开 sheet 数（决定后退幅度）。 */
  readonly depth: number;
  /** 本 sheet 的 `::backdrop` 是栈里唯一可见的 scrim。 */
  readonly ownsScrim: boolean;
  readonly isScrimHandoff: boolean;
  /** 本 sheet 被覆盖且不拥有 scrim：整个 dialog 可 inert + 对 AT 隐藏。 */
  readonly isBlocked: boolean;
  /** 关闭中且上方已有打开 sheet：backdrop 立即让出（不做淡入）。 */
  readonly isScrimTakenOver: boolean;
}

export const BOTTOM_SHEET_STACK_DEFAULT_VIEW: BottomSheetStackView = {
  isStacked: false,
  isTop: false,
  isCovered: false,
  depth: 0,
  ownsScrim: false,
  isScrimHandoff: false,
  isBlocked: false,
  isScrimTakenOver: false,
};

export interface BottomSheetStackHost {
  readonly key: object;
  /** Steps in a switcher keep one stack position across a handoff. */
  readonly flowKey?: object;
  /** host 的 dialog 是否在原生宿主里呈现（含退出过渡期间）。 */
  isPresented(): boolean;
  /** 调用方请求打开（含退出中的 sheet 为 false）。 */
  isOpenRequested(): boolean;
  /** 是否有 scrim（模态）。非模态 sheet 不参与堆叠。 */
  isModal(): boolean;
  /** 本 host 的 `<dialog>`；可空。 */
  getDialog(): HTMLDialogElement | null;
  /** 注册表把算好的视图推给 host。 */
  applyView(view: BottomSheetStackView): void;
  /** 数据源文档（默认 ownerDocument 的 dialog document）。 */
  getDocument?(): Document | null;
  getPanel?(): HTMLElement | null;
  focusRevealed?(): void;
  getOpener?(): HTMLElement | null;
  getReturnTarget?(): HTMLElement | null;
  acceptReplacement?(opener: HTMLElement | null, reversing: boolean): void;
  finishReplacement?(): void;
  startReplacement?(incoming: HTMLElement, entersInPlace: boolean): void;
}

interface Entry {
  host: BottomSheetStackHost;
  /** 打开顺序：presented 变 true 时取号。 */
  rank: number;
  wasPresented: boolean;
  wasOpen: boolean;
  isReplacementOutgoing: boolean;
  replacer: Entry | null;
  view: BottomSheetStackView;
}

const entries: Entry[] = [];
let rankCounter = 0;
interface ClosingGroup {
  readonly pending: Set<Entry>;
  readonly target: HTMLElement | null;
  cancelled: boolean;
}

const closingTogether = new Map<Entry, ClosingGroup>();

function leaveClosingGroup(entry: Entry): boolean {
  const group = closingTogether.get(entry);
  if (!group) return false;
  closingTogether.delete(entry);
  group.pending.delete(entry);
  if (!group.cancelled && group.pending.size === 0 && group.target?.isConnected) {
    returnFocusForLastInput(group.target);
  }
  return true;
}

export function reportClosedTogether(key: object): boolean {
  const entry = entries.find(candidate => candidate.host.key === key);
  return entry ? leaveClosingGroup(entry) : false;
}

const lastPress = new WeakMap<Document, {target: Element; at: number}>();
const pressListeners = new WeakMap<Document, () => void>();
const PRESS_ACTOR_WINDOW_MS = 1000;

function listenForPressActor(doc: Document): void {
  if (pressListeners.has(doc)) return;
  const types = ['pointerdown', 'click', 'keydown'];
  const record = (event: Event) => {
    const target = event.composedPath()[0] ?? event.target;
    if (isElement(target)) lastPress.set(doc, {target, at: Date.now()});
  };
  for (const type of types) doc.addEventListener(type, record, true);
  pressListeners.set(doc, () => {
    for (const type of types) doc.removeEventListener(type, record, true);
    lastPress.delete(doc);
    pressListeners.delete(doc);
  });
}

const pendingHandoffs = new Map<Document, Map<Entry, {open: boolean; rank: number}>>();

function scheduleHandoff(doc: Document): void {
  if (pendingHandoffs.has(doc)) return;
  const previous = new Map(
    entries.filter(entry => documentOf(entry) === doc)
      .map(entry => [entry, {open: entry.wasOpen, rank: entry.rank}] as const),
  );
  const press = lastPress.get(doc);
  const fallbackActor = deepActiveElement(doc);
  pendingHandoffs.set(doc, previous);
  queueMicrotask(() => {
    if (pendingHandoffs.get(doc) !== previous) return;
    pendingHandoffs.delete(doc);
    const current = entries.filter(entry => documentOf(entry) === doc);
    const opened = current.filter(entry => entry.host.isOpenRequested() && !previous.get(entry)?.open);
    const closed = current.filter(entry => !entry.host.isOpenRequested() && previous.get(entry)?.open);
    for (const entry of current) entry.wasOpen = entry.host.isOpenRequested();
    for (const entry of opened) {
      const group = closingTogether.get(entry);
      if (group) {
        group.cancelled = true;
        leaveClosingGroup(entry);
      }
      entry.isReplacementOutgoing = false;
    }
    if (opened.length === 0) {
      const members = closed.filter(entry => entry.host.isModal() && entry.host.isPresented() &&
        !entry.isReplacementOutgoing).sort((a, b) => a.rank - b.rank);
      if (members.length > 1 && !current.some(entry => entry.host.isModal() && entry.host.isOpenRequested())) {
        const group: ClosingGroup = {
          pending: new Set(members),
          target: members[0]!.host.getReturnTarget?.() ?? null,
          cancelled: false,
        };
        for (const member of members) closingTogether.set(member, group);
      }
    }
    const isReversing = opened.length === 1 && closed.length === 1 &&
      opened[0]?.replacer === closed[0];
    for (const retained of current) {
      const replacer = retained.replacer;
      if (!replacer) continue;
      if (opened.includes(retained) || !retained.host.isPresented()) {
        retained.replacer = null;
        retained.isReplacementOutgoing = false;
      } else if (closed.includes(replacer)) {
        retained.replacer = null;
        retained.isReplacementOutgoing = false;
        retained.host.finishReplacement?.();
      }
    }
    if (opened.length !== 1 || closed.length !== 1) return;

    const incoming = opened[0]!;
    const outgoing = closed[0]!;
    const sameMode = incoming.host.isModal() === outgoing.host.isModal();
    if (!sameMode || !outgoing.host.isPresented() || !outgoing.host.startReplacement ||
      !incoming.host.acceptReplacement) return;
    const oldRank = previous.get(outgoing)!.rank;
    if (current.some(entry => entry !== outgoing && entry !== incoming &&
      entry.host.isModal() === outgoing.host.isModal() &&
      previous.get(entry)?.open && previous.get(entry)!.rank > oldRank)) return;

    const incomingDialog = incoming.host.getDialog();
    const outgoingDialog = outgoing.host.getDialog();
    const panel = incoming.host.getPanel?.();
    if (!incomingDialog || !outgoingDialog || !panel ||
      containsAlongFlatTree(incomingDialog, outgoingDialog) || containsAlongFlatTree(outgoingDialog, incomingDialog)) return;
    const target = press?.target;
    const owner = target ? current.find(entry => containsAlongFlatTree(entry.host.getDialog(), target)) : undefined;
    const actor = press && target?.isConnected && Date.now() - press.at <= PRESS_ACTOR_WINDOW_MS &&
      (!owner || owner === outgoing || (previous.get(owner)?.open && !owner.isReplacementOutgoing))
      ? target : fallbackActor;
    if (!isReversing && actor && actor !== doc.body && !containsAlongFlatTree(outgoingDialog, actor)) return;
    if (lastPress.get(doc) === press) lastPress.delete(doc);
    outgoing.isReplacementOutgoing = true;
    outgoing.replacer = incoming;
    if (isReversing) incoming.rank = ++rankCounter;
    incoming.host.acceptReplacement(outgoing.host.getOpener?.() ?? null, isReversing);
    recompute(doc);
    outgoing.host.startReplacement(panel, isReversing);
  });
}

function sameView(a: BottomSheetStackView, b: BottomSheetStackView): boolean {
  return (
    a.isStacked === b.isStacked &&
    a.isTop === b.isTop &&
    a.isCovered === b.isCovered &&
    a.depth === b.depth &&
    a.ownsScrim === b.ownsScrim &&
    a.isScrimHandoff === b.isScrimHandoff &&
    a.isBlocked === b.isBlocked &&
    a.isScrimTakenOver === b.isScrimTakenOver
  );
}

function documentOf(entry: Entry): Document | null {
  const explicit = entry.host.getDocument?.() ?? null;
  if (explicit != null) return explicit;
  const dialog = entry.host.getDialog();
  return dialog?.ownerDocument ?? null;
}

/**
 * 每个文档重算视图。
 *
 * 打开中的模态 sheet 组成一个栈；非模态 sheet 不参与（官方：非模态彼此
 * replace，但从不堆叠）。
 */
function recompute(doc: Document): void {
  listenForPressActor(doc);
  scheduleHandoff(doc);
  const inDoc = entries.filter(entry => documentOf(entry) === doc);
  // 呈现过的 host 保持 rank；新呈现的取新号（打开顺序）。
  for (const entry of inDoc) {
    const presented = entry.host.isPresented();
    if (presented && !entry.wasPresented) {
      const flow = entry.host.flowKey;
      const retained = flow == null ? undefined : inDoc.find(candidate =>
        candidate !== entry && candidate.host.flowKey === flow && candidate.wasPresented,
      );
      entry.rank = retained?.rank ?? ++rankCounter;
    }
    entry.wasPresented = presented;
  }
  const modalPresented = inDoc
    .filter(entry => entry.host.isModal() && entry.host.isPresented())
    .sort((a, b) => a.rank - b.rank);
  const open = modalPresented.filter(entry => entry.host.isOpenRequested());
  const topOpen = open[open.length - 1] ?? null;
  const stacked = modalPresented.length >= 2;
  const scrimOwner = modalPresented.find(entry => entry.host.isOpenRequested() ||
    entry.isReplacementOutgoing) ?? null;
  for (const entry of inDoc) {
    let view = BOTTOM_SHEET_STACK_DEFAULT_VIEW;
    if (entry.host.isModal() && entry.host.isPresented()) {
      const isOpen = entry.host.isOpenRequested();
      const index = open.indexOf(entry);
      const isTop = isOpen && entry === topOpen;
      const depth = isOpen && index >= 0 ? open.length - 1 - index : 0;
      const ownsScrim = entry === scrimOwner;
      const element = entry.host.getDialog();
      const containsPresented = element != null && modalPresented.some(other => {
        const dialog = other.host.getDialog();
        return other !== entry && dialog != null && containsAlongFlatTree(element, dialog);
      });
      view = {
        isStacked: stacked,
        isTop,
        isCovered: isOpen && depth > 0,
        depth,
        ownsScrim,
        isScrimHandoff: ownsScrim && isOpen && modalPresented.some(other =>
          other.rank < entry.rank && !other.host.isOpenRequested()),
        isBlocked: isOpen && depth > 0 && !containsPresented,
        isScrimTakenOver: !isOpen && scrimOwner != null && !ownsScrim,
      };
      // 退出中的 sheet 不后退（保持在它最后的位置/由 CSS 退出过渡处理）。
    }
    if (!sameView(entry.view, view)) {
      entry.view = view;
      entry.host.applyView(view);
    }
  }
}

/** 校正顶层顺序：dialog[open] 的顺序与打开顺序不一致时重排。 */
function reconcileTopLayer(doc: Document): void {
  const modalOpen = entries
    .filter(
      entry =>
        documentOf(entry) === doc &&
        entry.host.isModal() &&
        entry.host.isPresented() &&
        entry.host.isOpenRequested(),
    )
    .sort((a, b) => a.rank - b.rank)
    .map(entry => entry.host.getDialog())
    .filter((dialog): dialog is HTMLDialogElement => dialog != null);
  if (modalOpen.length < 2) return;
  const shownOrder = Array.from(doc.querySelectorAll<HTMLDialogElement>('dialog[open]')).filter(
    dialog => modalOpen.includes(dialog),
  );
  let mismatch = -1;
  for (let i = 0; i < modalOpen.length; i += 1) {
    if (shownOrder[i] !== modalOpen[i]) {
      mismatch = i;
      break;
    }
  }
  if (mismatch < 0) return;
  // 从第一个不一致处起全部关闭，再按打开顺序重新 showModal（官方同策略）。
  for (let i = mismatch; i < modalOpen.length; i += 1) {
    const dialog = modalOpen[i]!;
    try {
      if (dialog.open) dialog.close();
    } catch {
      // 原生 API 不可用：保持现状。
    }
  }
  for (let i = mismatch; i < modalOpen.length; i += 1) {
    const dialog = modalOpen[i]!;
    try {
      if (!dialog.open) {
        dialog.showModal();
        notifyTopLayerEntry();
      }
    } catch {
      // 已呈现或原生 API 不可用。
    }
  }
}

function notifyAll(): void {
  const docs = new Set<Document>();
  for (const entry of entries) {
    const doc = documentOf(entry);
    if (doc != null) docs.add(doc);
  }
  for (const doc of docs) {
    recompute(doc);
    reconcileTopLayer(doc);
    promoteDeferredSheets(doc);
  }
}

/**
 * 注册一个 BottomSheet host。返回注销函数。
 * 注册即重算一次（例如第二个 sheet 打开前已挂载）。
 */
export function registerBottomSheetHost(host: BottomSheetStackHost): () => void {
  const entry: Entry = {
    host,
    rank: 0,
    wasPresented: false,
    wasOpen: false,
    isReplacementOutgoing: false,
    replacer: null,
    view: BOTTOM_SHEET_STACK_DEFAULT_VIEW,
  };
  entries.push(entry);
  notifyAll();
  return () => {
    const index = entries.indexOf(entry);
    const doc = documentOf(entry);
    if (index >= 0) entries.splice(index, 1);
    for (const retained of entries.filter(candidate => candidate.replacer === entry)) {
      retained.replacer = null;
      retained.isReplacementOutgoing = false;
      retained.host.finishReplacement?.();
    }
    leaveClosingGroup(entry);
    if (doc && !entries.some(candidate => documentOf(candidate) === doc)) pressListeners.get(doc)?.();
    notifyAll();
  };
}

/** host 的呈现/打开态变化后调用（提交阶段，绘制前）。 */
export function notifyBottomSheetHostChanged(key: object): void {
  const entry = entries.find(candidate => candidate.host.key === key);
  if (entry != null) {
    const doc = documentOf(entry);
    if (doc != null) {
      recompute(doc);
      reconcileTopLayer(doc);
      promoteDeferredSheets(doc);
      return;
    }
  }
  notifyAll();
}

function adjacentOpenModal(key: object, direction: 'above' | 'beneath'): Entry | null {
  const entry = entries.find(candidate => candidate.host.key === key);
  if (!entry) return null;
  const doc = documentOf(entry);
  let nearest: Entry | null = null;
  const sign = direction === 'above' ? 1 : -1;
  for (const candidate of entries) {
    if (documentOf(candidate) !== doc || !candidate.host.isModal() ||
      !candidate.host.isPresented() || !candidate.host.isOpenRequested()) continue;
    const distance = sign * (candidate.rank - entry.rank);
    if (distance > 0 && (!nearest || distance < sign * (nearest.rank - entry.rank))) {
      nearest = candidate;
    }
  }
  return nearest;
}

export function getBottomSheetBeneath(key: object) {
  const entry = adjacentOpenModal(key, 'beneath');
  const element = entry?.host.getDialog();
  if (!entry || !element) return null;
  return {element, focus: () => entry.host.focusRevealed?.()};
}

export function hasBottomSheetAbove(key: object): boolean {
  return adjacentOpenModal(key, 'above') != null;
}

/** 读取某 host 的当前视图（测试 / 诊断用）。 */
export function getBottomSheetStackView(key: object): BottomSheetStackView {
  const entry = entries.find(candidate => candidate.host.key === key);
  return entry?.view ?? BOTTOM_SHEET_STACK_DEFAULT_VIEW;
}

/** 测试专用：清空注册表（不影响已挂载组件持有的引用）。 */
export function __resetBottomSheetStackForTest(): void {
  entries.length = 0;
  rankCounter = 0;
  pendingHandoffs.clear();
  closingTogether.clear();
}

interface DeferredSheets {
  readonly sheets: Map<HTMLDialogElement, HTMLElement | null>;
  readonly blockers: WeakSet<Element>;
  stop(): void;
}

const deferredSheets = new WeakMap<Document, DeferredSheets>();

function modalsOutside(dialog: HTMLDialogElement): HTMLDialogElement[] {
  return Array.from(dialog.ownerDocument.querySelectorAll<HTMLDialogElement>('dialog[open]'))
    .filter(modal => modal !== dialog && !containsAlongFlatTree(modal, dialog) &&
      !modal.hasAttribute('inert') && modal.getAttribute('aria-hidden') !== 'true' &&
      !entries.some(entry => entry.host.getDialog() === modal && !entry.host.isOpenRequested()) &&
      (isModalDialog(modal) || modal.getAttribute('aria-modal') === 'true'));
}

function releaseDeferral(doc: Document, deferred: DeferredSheets): void {
  if (deferred.sheets.size > 0) return;
  deferred.stop();
  deferredSheets.delete(doc);
}

export function cancelDeferredNonModalSheet(dialog: HTMLDialogElement): void {
  const doc = dialog.ownerDocument;
  const deferred = deferredSheets.get(doc);
  if (!deferred) return;
  deferred.sheets.delete(dialog);
  releaseDeferral(doc, deferred);
}

function deferSheet(dialog: HTMLDialogElement, panel: HTMLElement | null, blockers: HTMLDialogElement[]): void {
  const doc = dialog.ownerDocument;
  let deferred = deferredSheets.get(doc);
  if (!deferred) {
    const known = new WeakSet<Element>();
    const promote = () => promoteDeferredSheets(doc);
    const Observer = (doc.defaultView as (Window & typeof globalThis) | null)?.MutationObserver;
    const observer = Observer ? new Observer(records => {
      const removedBlocker = records.some(record => Array.from(record.removedNodes).some(node => {
        if (node.nodeType !== 1) return false;
        const element = node as Element;
        return known.has(element) || Array.from(element.querySelectorAll('dialog')).some(modal => known.has(modal));
      }));
      if (removedBlocker) promote();
    }) : null;
    observer?.observe(doc, {subtree: true, childList: true});
    doc.addEventListener('close', promote, true);
    deferred = {
      sheets: new Map(),
      blockers: known,
      stop() {
        observer?.disconnect();
        doc.removeEventListener('close', promote, true);
      },
    };
    deferredSheets.set(doc, deferred);
  }
  deferred.sheets.set(dialog, panel);
  for (const modal of blockers) deferred.blockers.add(modal);
}

function promoteDeferredSheets(doc: Document): void {
  const deferred = deferredSheets.get(doc);
  if (!deferred) return;
  for (const [dialog, panel] of [...deferred.sheets]) {
    if (!dialog.isConnected || !dialog.open) {
      deferred.sheets.delete(dialog);
      continue;
    }
    const blockers = modalsOutside(dialog);
    if (blockers.length > 0) {
      for (const modal of blockers) deferred.blockers.add(modal);
      continue;
    }
    deferred.sheets.delete(dialog);
    const active = deepActiveElementFor(dialog);
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
    showNonModalSheet(dialog, panel);
    if (isHTMLElement(active) && active.isConnected && deepActiveElementFor(active) !== active) {
      active.focus({preventScroll: true});
    }
  }
  releaseDeferral(doc, deferred);
}

export function showNonModalSheet(dialog: HTMLDialogElement, panel: HTMLElement | null): void {
  const blockers = modalsOutside(dialog);
  if (typeof dialog.showPopover !== 'function' || blockers.length > 0) {
    if (typeof dialog.show === 'function') dialog.show();
    else dialog.setAttribute('open', '');
    if (blockers.length > 0 && typeof dialog.showPopover === 'function') deferSheet(dialog, panel, blockers);
    return;
  }

  // Point native autofocus at the panel while the popover focusing steps run.
  const hadAutofocus = panel?.hasAttribute('autofocus') ?? false;
  if (panel && !hadAutofocus) panel.setAttribute('autofocus', '');
  try {
    dialog.showPopover();
  } finally {
    if (panel && !hadAutofocus) panel.removeAttribute('autofocus');
  }
  notifyTopLayerEntry();
}

export interface BottomSheetScrimWrite {
  cancel: (() => void) | null;
}

export function cancelScrimWrite(pending: BottomSheetScrimWrite): void {
  pending.cancel?.();
  pending.cancel = null;
}

export function writeScrimOpacity(
  dialog: HTMLDialogElement,
  opacity: '0' | '1' | '',
  pending: BottomSheetScrimWrite,
): void {
  const {style} = dialog;
  if (style.getPropertyValue('--_sheet-scrim-opacity') === opacity) return;
  const view = dialog.ownerDocument.defaultView;
  const pin = dialog.open && typeof view?.requestAnimationFrame === 'function';
  cancelScrimWrite(pending);
  if (pin) style.setProperty('--_sheet-scrim-duration', '0s');
  if (opacity === '') style.removeProperty('--_sheet-scrim-opacity');
  else style.setProperty('--_sheet-scrim-opacity', opacity);
  if (!pin) return;
  let frame = view!.requestAnimationFrame(() => {
    frame = view!.requestAnimationFrame(() => {
      pending.cancel = null;
      style.removeProperty('--_sheet-scrim-duration');
    });
  });
  pending.cancel = () => {
    view!.cancelAnimationFrame(frame);
    style.removeProperty('--_sheet-scrim-duration');
  };
}
