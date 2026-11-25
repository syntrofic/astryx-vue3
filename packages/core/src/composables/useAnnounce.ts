// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useAnnounce.ts（共享 live region 核心子集）

/**
 * @file useAnnounce.ts
 * @output useAnnounce / AnnounceFn / AnnouncePoliteness / UseAnnounceOptions /
 *   WithdrawAnnouncement / announceMessage / clearRegion /
 *   __resetLiveRegionsForTest
 * @position 屏幕阅读器播报的唯一入口。消息写入常驻的、视觉隐藏的 polite /
 *   assertive live region；同一帧的多条消息按顺序合并为一次播报；完全相同的
 *   消息只保留一次；播报后约 2s 清空，避免过期的状态文本留在可访问性树里。
 *
 * 官方语义（逐条保留）：
 * - 两个 live region 在首次使用时创建并**常驻挂载**（很多屏幕阅读器不会播报
 *   「创建时已带内容」的 region，只会播报已挂载空 region 的文本变化）。
 * - 写入前先清空 region，再在下一帧写入合并后的文本（部分 AT 会吞掉同帧的
 *   清空+重设）。
 * - `hasReplace` 的实例每次写入会撤回自己上一条「尚未被 AT 读取」的消息，
 *   于是快速连续的状态更新（如搜索结果数）只会播报最新一条。
 * - 空字符串消息 = 清空该区域（连同尚未暴露的待播报消息）。
 *
 * 原生模态使用自己的 live region，并在退出时交接未播报内容。
 */

import {hasInjectionContext, inject, type InjectionKey} from 'vue';
import {sharedState, sharedWeakMap} from '../utils/sharedRealm';
import {isModalDialog} from './nodeType';

/**
 * 播报紧急程度：
 * - `'polite'`（默认）：屏幕阅读器空闲时播报。状态更新、结果数量等。
 * - `'assertive'`：打断当前播报。只用于错误和时效性告警。
 */
export type AnnouncePoliteness = 'polite' | 'assertive';

/** 命令式播报函数。 */
export type AnnounceFn = (
  message: string,
  politeness?: AnnouncePoliteness,
) => void;

/** `useAnnounce` 的选项。 */
export interface UseAnnounceOptions {
  /**
   * 本实例的每条消息会撤回本实例上一条尚未被 AT 读取的消息（无论紧急程度）；
   * 已被读取的消息保留。其它实例的消息仍会合并进来。用于「一个状态」的播报
   * （如结果数量）。
   * @default false
   */
  hasReplace?: boolean;
}

/** 在消息尚未暴露前撤回一个播报者的份额。 */
export type WithdrawAnnouncement = () => void;

/**
 * One announcer's share of words on their way to being exposed. Whatever
 * holds the words keeps the receipt beside them; when the words move — a
 * modal hands them to the channel exposed after it, or releases words it
 * held through an exit — the mover points the receipt at the new place, so
 * the announcer's handle follows its words. @internal
 */
export interface AnnounceReceipt {
  withdraw: WithdrawAnnouncement | null;
}

/** Words waiting to be exposed, with their announcers' receipts. @internal */
export interface WaitingWords {
  readonly text: string;
  readonly receipts: ReadonlyArray<AnnounceReceipt>;
}

/**
 * The announcer's handle to `receipt`: it takes back the words wherever they
 * are now, once. @internal
 */
export function handleOf(receipt: AnnounceReceipt): WithdrawAnnouncement {
  return () => {
    const withdraw = receipt.withdraw;
    receipt.withdraw = null;
    withdraw?.();
  };
}

/**
 * Move `waiting` words elsewhere, one delivery per announcer and in order,
 * and point each receipt at its delivery, so every announcer can still take
 * back its own share. The deliveries join where they land, so the words are
 * spoken once. @internal
 */
export function forwardWaiting(
  waiting: ReadonlyArray<WaitingWords>,
  deliver: (text: string) => WithdrawAnnouncement | null,
): void {
  for (const {text, receipts} of waiting) {
    for (const receipt of receipts) {
      receipt.withdraw = deliver(text);
    }
  }
}

const CONTAINER_ATTR = 'data-astryx-live-region';

// 与 VisuallyHidden 相同的 clip 方案；内联，因此没有样式表也能工作。
const VISUALLY_HIDDEN_CSS =
  'position:absolute;width:1px;height:1px;margin:-1px;padding:0;' +
  'overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;' +
  'inset-block-start:0;inset-inline-start:0;pointer-events:none;' +
  'user-select:none;';

interface LiveRegions {
  polite: HTMLElement;
  assertive: HTMLElement;
}

/** 屏幕阅读器读完消息所需时间；随后的清空把过期状态文本移出可访问性树。 */
const CLEAR_DELAY_MS = 2000;

interface PendingMessage {
  text: string;
  holders: number;
}

type FrameHandle = number | ReturnType<typeof setTimeout>;

interface Channel {
  clearTimers: Record<AnnouncePoliteness, ReturnType<typeof setTimeout> | null>;
  pendingFrames: Record<AnnouncePoliteness, FrameHandle | null>;
  pendingMessages: Record<AnnouncePoliteness, PendingMessage[]>;
  /** 最近一次 announce 加入的待播报消息，直到其播报者撤回。 */
  lastJoined: PendingMessage | null;
  /** live region 只创建一次并常驻（见 getRegions）。 */
  regions: LiveRegions | null;
  modalRoute: ModalRoute | null;
}

const channel = sharedState<Channel>('vue/hooks/use-announce/channel', 1, () => ({
  clearTimers: {polite: null, assertive: null},
  pendingFrames: {polite: null, assertive: null},
  pendingMessages: {polite: [], assertive: []},
  lastJoined: null,
  regions: null,
  modalRoute: null,
}));

function requestFrame(callback: () => void): FrameHandle {
  if (typeof requestAnimationFrame === 'function') {
    return requestAnimationFrame(() => callback());
  }
  return setTimeout(callback, 16);
}

function cancelFrame(handle: FrameHandle): void {
  if (typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(handle as number);
  } else {
    clearTimeout(handle as ReturnType<typeof setTimeout>);
  }
}

function cancelScheduledClear(politeness: AnnouncePoliteness): void {
  const timer = channel.clearTimers[politeness];
  if (timer != null) {
    clearTimeout(timer);
    channel.clearTimers[politeness] = null;
  }
}

function cancelPendingFrames(politeness: AnnouncePoliteness): void {
  const frame = channel.pendingFrames[politeness];
  if (frame != null) {
    cancelFrame(frame);
    channel.pendingFrames[politeness] = null;
  }
  channel.pendingMessages[politeness] = [];
}

function scheduleClear(
  politeness: AnnouncePoliteness,
  target: HTMLElement,
): void {
  cancelScheduledClear(politeness);
  channel.clearTimers[politeness] = setTimeout(() => {
    channel.clearTimers[politeness] = null;
    target.textContent = '';
  }, CLEAR_DELAY_MS);
}

function createRegion(politeness: AnnouncePoliteness): HTMLElement {
  const el = document.createElement('div');
  el.setAttribute(CONTAINER_ATTR, politeness);
  el.setAttribute('aria-live', politeness);
  el.setAttribute('aria-atomic', 'true');
  el.setAttribute('role', politeness === 'assertive' ? 'alert' : 'status');
  el.style.cssText = VISUALLY_HIDDEN_CSS;
  document.body.appendChild(el);
  return el;
}

function getRegions(): LiveRegions | null {
  if (typeof document === 'undefined') {
    return null;
  }
  if (channel.regions) {
    // 测试清理可能把 region 从 DOM 移除；重新挂上。
    if (!channel.regions.polite.isConnected) {
      document.body.appendChild(channel.regions.polite);
    }
    if (!channel.regions.assertive.isConnected) {
      document.body.appendChild(channel.regions.assertive);
    }
    return channel.regions;
  }
  channel.regions = {
    polite: createRegion('polite'),
    assertive: createRegion('assertive'),
  };
  return channel.regions;
}

/**
 * 把 `message` 写入 `politeness` 的共享 region，并与尚未暴露的消息合并。
 * 返回「在它等待暴露前撤回本次写入」的函数。
 */
export function announceMessage(
  message: string,
  politeness: AnnouncePoliteness,
): WithdrawAnnouncement | null {
  const regions = getRegions();
  if (!regions) {
    return null;
  }
  const target =
    politeness === 'assertive' ? regions.assertive : regions.polite;
  const repeat = channel.pendingMessages[politeness].find(
    pending => pending.text === message,
  );
  if (repeat != null) {
    repeat.holders += 1;
    channel.lastJoined = repeat;
    return () => withdrawPendingAnnouncement(repeat, politeness);
  }
  const pending: PendingMessage = {text: message, holders: 1};
  channel.pendingMessages[politeness].push(pending);
  channel.lastJoined = pending;
  if (channel.pendingFrames[politeness] == null) {
    // 先清空，这样新文本与旧文本相同时变化依然可见（部分 AT 忽略相同内容）。
    target.textContent = '';
    // 部分 AT 会把同帧的清空 + 重设合并；下一帧重设更可靠。
    channel.pendingFrames[politeness] = requestFrame(() => {
      channel.pendingFrames[politeness] = null;
      target.textContent = channel.pendingMessages[politeness]
        .map(entry => entry.text)
        .join(' ');
      channel.pendingMessages[politeness] = [];
    });
  }
  // 清空让最后一条消息离开可访问性树；每次 announce 都重置延迟。
  scheduleClear(politeness, target);
  return () => withdrawPendingAnnouncement(pending, politeness);
}

/**
 * 清空某个 region 的待播报内容，而不播报新消息。触发上下文消失时使用
 * （例如搜索词被清空），避免过期状态文本留在可访问性树里。
 */
export function clearRegion(politeness: AnnouncePoliteness): void {
  cancelPendingFrames(politeness);
  cancelScheduledClear(politeness);
  if (!channel.regions) {
    return;
  }
  const target =
    politeness === 'assertive'
      ? channel.regions.assertive
      : channel.regions.polite;
  target.textContent = '';
}

/**
 * 返回一个命令式 `announce(message, politeness?)`，通过常驻的、视觉隐藏的
 * live region 播报消息。
 *
 * 同帧播报按顺序合并为一条；完全相同的重复只保留一次；每条消息在播报约 2s
 * 后自动清空（再次播报会重置计时）。
 *
 * @param options - `hasReplace`（默认 false）
 */
export function useAnnounce(options: UseAnnounceOptions = {}): AnnounceFn {
  const announce = useAnnounceWithReceipt(options);
  return (message, politeness) => { announce(message, politeness); };
}

/** Internal writer for an owner that renders its native dialog as a child. */
export function useAnnounceAt(getElement: () => Element | null, options: UseAnnounceOptions = {}): AnnounceFn {
  const announce = useAnnounceWithReceipt(options, getElement);
  return (message, politeness) => { announce(message, politeness); };
}

/** Internal writer for controls that can withdraw an unexposed busy start. */
export function useAnnounceWithReceipt(
  {hasReplace = false}: UseAnnounceOptions = {},
  getElement?: () => Element | null,
) {
  const modal = hasInjectionContext() ? inject(ModalAnnounceContext, null) : null;
  // `hasReplace` 实例最近一次写入；下一次写入在它尚未被 AT 读取时撤回它。
  let withdrawPrevious: WithdrawAnnouncement | null = null;
  return (message: string, politeness: AnnouncePoliteness = 'polite') => {
    if (hasReplace) {
      const previous = withdrawPrevious;
      withdrawPrevious = null;
      previous?.();
    }
    let written: WithdrawAnnouncement | null;
    const element = getElement?.() ?? null;
    const containingDialog = enclosingModalDialog(element);
    if (modal != null && channel.modalRoute != null && (!containingDialog || element !== containingDialog)) {
      written = channel.modalRoute.announce(modal, message, politeness);
    } else if (containingDialog) {
      written = announceInModal(containingDialog, message, politeness);
    } else if (!message) {
      // 空消息 = 清空 region（连同尚未暴露的消息）。
      clearRegion(politeness);
      written = null;
    } else {
      written = announceMessage(message, politeness);
    }
    if (hasReplace) {
      withdrawPrevious = written;
    }
    return written;
  };
}

// Inside an Astryx modal (AST-086 FR14)
//
// The modal route lives in `modalAnnounce.ts`. ModalAnnounceProvider imports
// it, and it installs itself here when it loads. A component that calls
// `useAnnounce` but renders no modal never loads it. This module keeps what a
// caller without an Astryx modal needs: the region writer for a native modal
// that an app renders, and the DOM walk that finds that modal.

const MODAL_REGION_ATTR = 'data-astryx-modal-live-region';

/**
 * What an Astryx modal tells the hooks beneath it: where its dialog element
 * is, and the modal above it, so a caller inside a non-modal sheet nested in
 * a modal still finds the modal.
 */
export interface ModalAnnounceScope {
  dialogRef: {readonly current: HTMLDialogElement | null};
  // The owner's intent: open or presented in this render. A dialog that is
  // meant to be open but is not open yet is being presented in this commit.
  isOpen: boolean;
  parent: ModalAnnounceScope | null;
}

export const ModalAnnounceContext: InjectionKey<ModalAnnounceScope | null> =
  Symbol.for('astryx.vue.modalAnnounceContext');

/** The modal route `modalAnnounce.ts` installs when a provider loads it. */
export interface ModalRoute {
  /**
   * `useAnnounce` from inside `scope`: route `message` by where it is, and
   * return how to take this write back while it waits (a `hasReplace`
   * instance's next message does).
   */
  announce(
    scope: ModalAnnounceScope,
    message: string,
    politeness: AnnouncePoliteness,
  ): WithdrawAnnouncement | null;
  /**
   * Speak inside `dialog` with the exposure, covered and hold rules, and
   * return how to take this write back while it waits.
   */
  announceInModal(
    dialog: HTMLDialogElement,
    message: string,
    politeness: AnnouncePoliteness,
  ): WithdrawAnnouncement | null;
}

/** Called once by `modalAnnounce.ts` as it loads. @internal */
export function installModalRoute(route: ModalRoute): void {
  channel.modalRoute = route;
}

/** Whether `dialog` is open as a native modal right now. */
export function isOpenModal(
  dialog: HTMLDialogElement | null | undefined,
): dialog is HTMLDialogElement & {readonly open: true} {
  return dialog != null && dialog.open && isModalDialog(dialog);
}

/**
 * The nearest open native modal dialog enclosing `element` in the DOM, Astryx
 * or app-rendered. Internal: the busy-announcement hook routes by its owner's
 * element so a busy start inside a native modal an app renders without Astryx
 * is still heard inside it.
 */
export function enclosingModalDialog(
  element: Element | null | undefined,
): HTMLDialogElement | null {
  let dialog = element?.closest('dialog') ?? null;
  while (dialog != null) {
    if (isOpenModal(dialog)) {
      return dialog;
    }
    dialog = dialog.parentElement?.closest('dialog') ?? null;
  }
  return null;
}

/**
 * Speak `message` through the modal `dialog`'s own live region. With the
 * modal route loaded (an Astryx modal is in the tree) the route applies its
 * exposure, covered and hold rules; without it — a native modal an app
 * renders without Astryx, and no Astryx modal anywhere — the words are
 * written to the dialog while it is open as a modal, else to the shared
 * channel. Returns how to take the words back while they wait, wherever they
 * move, so a busy start overtaken by its own outcome is never heard ahead of
 * it inside a modal. Internal: used by the busy-announcement hook.
 */
export function announceInModal(
  dialog: HTMLDialogElement,
  message: string,
  politeness: AnnouncePoliteness = 'polite',
): WithdrawAnnouncement | null {
  if (channel.modalRoute != null) {
    return channel.modalRoute.announceInModal(dialog, message, politeness);
  }
  if (!message) {
    if (isOpenModal(dialog)) clearModalRegion(dialog, politeness);
    else clearRegion(politeness);
    return null;
  }
  if (isOpenModal(dialog)) {
    return writeModalRegion(dialog, message, politeness);
  }
  return announceMessage(message, politeness);
}

/** What the route asks of the writer in the write frame. @internal */
export interface ModalWriteGuard {
  isExposed: () => boolean;
  /** Deliver the waiting words elsewhere, forwarding their receipts. */
  redirect: (waiting: ReadonlyArray<WaitingWords>) => void;
}

// The pending state of each in-dialog region: the messages written since its
// text was last exposed, the frame that exposes them, the next frame, and the
// clear timer. Assistive technology does not take text in the frame that sets
// it. So a message that arrives before the next frame joins the words.
interface ModalPending {
  messages: string[];
  // One receipt for each announcer of a message. When one announcer withdraws
  // its share, the message stays for the others. The map is new after each
  // exposure, so a receipt never reaches equal words written later.
  receipts: Map<string, AnnounceReceipt[]>;
  frame: FrameHandle | null;
  settleFrame: FrameHandle | null;
  timer: ReturnType<typeof setTimeout> | null;
}

const pendingByRegion = sharedWeakMap<HTMLElement, ModalPending>(
  'vue/hooks/use-announce/pending-by-region',
  1,
);

function cancelPending(pending: ModalPending): void {
  if (pending.frame != null) {
    cancelFrame(pending.frame);
  }
  if (pending.settleFrame != null) {
    cancelFrame(pending.settleFrame);
  }
  if (pending.timer != null) {
    clearTimeout(pending.timer);
  }
}

/** Words written to `target` that assistive technology has not had yet. */
export function unexposedMessages(target: HTMLElement): string[] {
  return unexposedWords(target).map(words => words.text);
}

function waitingIn(pending: ModalPending): WaitingWords[] {
  return pending.messages.map(text => ({
    text,
    receipts: pending.receipts.get(text) ?? [],
  }));
}

/**
 * The words written to `target` that assistive technology has not had yet,
 * with their announcers' receipts, for a hand-off that forwards them.
 */
export function unexposedWords(target: HTMLElement): WaitingWords[] {
  const pending = pendingByRegion.get(target);
  if (pending == null) {
    return [];
  }
  return pending.frame != null || pending.settleFrame != null
    ? waitingIn(pending)
    : [];
}

export function modalRegion(
  dialog: HTMLDialogElement,
  politeness: AnnouncePoliteness,
): HTMLElement | null {
  return dialog.querySelector<HTMLElement>(
    `:scope > [${MODAL_REGION_ATTR}="${politeness}"]`,
  );
}

/**
 * The dialog's own live region for one urgency, created empty on first use
 * and kept as a direct child of the dialog so it survives the dialog's
 * content re-rendering.
 */
function ensureModalRegion(
  dialog: HTMLDialogElement,
  politeness: AnnouncePoliteness,
): HTMLElement {
  let region = modalRegion(dialog, politeness);
  if (region == null) {
    region = dialog.ownerDocument.createElement('div');
    region.setAttribute(MODAL_REGION_ATTR, politeness);
    region.setAttribute(
      'role',
      politeness === 'assertive' ? 'alert' : 'status',
    );
    region.setAttribute('aria-live', politeness);
    region.setAttribute('aria-atomic', 'true');
    region.style.cssText = VISUALLY_HIDDEN_CSS;
    dialog.appendChild(region);
  }
  return region;
}

/**
 * Write `message` to the modal `dialog`'s own live region for `politeness`,
 * joining it to messages written there that are not yet exposed and saying
 * an identical repeat once. The region-writing core, shared by the full
 * modal route and by the busy-announcement hook's fallback for a native
 * modal an app renders without Astryx. `guard`, supplied by the route,
 * re-checks exposure in the write frame and redirects the waiting words when
 * the dialog stopped being exposed meanwhile. Returns this announcer's
 * handle: it takes back only its own share, only while the words wait, and
 * follows them when the route moves them.
 */
export function writeModalRegion(
  dialog: HTMLDialogElement,
  message: string,
  politeness: AnnouncePoliteness,
  guard?: ModalWriteGuard,
): WithdrawAnnouncement {
  const target = ensureModalRegion(dialog, politeness);
  const unexposed = unexposedMessages(target);
  const messages = unexposed.includes(message)
    ? unexposed
    : [...unexposed, message];
  const previous = pendingByRegion.get(target);
  const receipts =
    unexposed.length > 0 && previous != null
      ? previous.receipts
      : new Map<string, AnnounceReceipt[]>();
  const receipt: AnnounceReceipt = {withdraw: null};
  receipts.set(message, [...(receipts.get(message) ?? []), receipt]);
  if (previous != null) {
    cancelPending(previous);
  }
  // Clear first, so the change is seen when the new text equals the old
  // text. Some assistive technology ignores identical content.
  target.textContent = '';
  const pending: ModalPending = {
    messages,
    receipts,
    frame: null,
    settleFrame: null,
    timer: null,
  };
  pending.frame = requestFrame(() => {
    pending.frame = null;
    if (guard != null && !guard.isExposed()) {
      // The region stopped being exposed after the call. Send the words and
      // their receipts to where they will be heard.
      pendingByRegion.delete(target);
      guard.redirect(waitingIn(pending));
      return;
    }
    target.textContent = pending.messages.join(' ');
    pending.settleFrame = requestFrame(() => {
      pending.settleFrame = null;
    });
    pending.timer = setTimeout(() => {
      target.textContent = '';
      pendingByRegion.delete(target);
    }, CLEAR_DELAY_MS);
  });
  pendingByRegion.set(target, pending);
  receipt.withdraw = () => withdrawFromRegion(target, message, receipt);
  return handleOf(receipt);
}

/**
 * Withdraw one announcer's share of `message` from `target` while it is not
 * yet exposed. Then a busy start overtaken by its outcome is never heard, and
 * a `hasReplace` instance's next message replaces its previous one. The
 * message stays while another announcer holds it. A receipt that is not among
 * the waiting words takes back nothing.
 */
function withdrawFromRegion(
  target: HTMLElement,
  message: string,
  receipt: AnnounceReceipt,
): void {
  const pending = pendingByRegion.get(target);
  if (
    pending == null ||
    (pending.frame == null && pending.settleFrame == null)
  ) {
    return;
  }
  const receipts = pending.receipts.get(message);
  const at = receipts?.indexOf(receipt) ?? -1;
  if (receipts == null || at < 0) {
    return;
  }
  receipts.splice(at, 1);
  if (receipts.length > 0) {
    return;
  }
  pending.receipts.delete(message);
  pending.messages = pending.messages.filter(text => text !== message);
  if (pending.messages.length === 0) {
    cancelPending(pending);
    pendingByRegion.delete(target);
    target.textContent = '';
  } else if (pending.frame == null) {
    // Already written this frame, not yet taken: show the rest.
    target.textContent = pending.messages.join(' ');
  }
}

/**
 * Withdraw whatever the dialog's region for `politeness` holds or is about to
 * hold, as an empty message does on the shared channel. A dialog that never
 * announced has no region and nothing to clear.
 */
export function clearModalRegion(
  dialog: HTMLDialogElement,
  politeness: AnnouncePoliteness,
): void {
  const region = modalRegion(dialog, politeness);
  if (region == null) {
    return;
  }
  const pending = pendingByRegion.get(region);
  if (pending != null) {
    cancelPending(pending);
    pendingByRegion.delete(region);
  }
  region.textContent = '';
}

/**
 * 测试专用：移除单例 live region 并重置状态，让每个用例从干净状态开始。
 * 不属于公开运行时 API。
 * @internal
 */
export function __resetLiveRegionsForTest(): void {
  cancelPendingFrames('polite');
  cancelPendingFrames('assertive');
  cancelScheduledClear('polite');
  cancelScheduledClear('assertive');
  channel.lastJoined = null;
  if (channel.regions) {
    channel.regions.polite.remove();
    channel.regions.assertive.remove();
    channel.regions = null;
  }
}

/**
 * 撤回一个播报者尚未暴露的份额。消息仍被其它播报者持有时保留。
 * @internal
 */
function withdrawPendingAnnouncement(
  joined: PendingMessage,
  politeness: AnnouncePoliteness,
): void {
  const pending = channel.pendingMessages[politeness];
  const index = pending.indexOf(joined);
  if (index < 0) {
    return;
  }
  const entry = pending[index];
  if (entry == null) {
    return;
  }
  entry.holders -= 1;
  if (entry.holders <= 0) {
    pending.splice(index, 1);
  }
}
