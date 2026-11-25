// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/keyboard/keyboardHeight.ts（核心子集）

/**
 * @file keyboardHeight.ts
 * @input window 的 visualViewport、focus / blur / resize 事件，以及布局视口高度
 * @output 软键盘模块：measureKeyboardHeight / isKeyboardMeasurable /
 *   hasVirtualKeyboard / subscribeKeyboardHeight / getKeyboardHeight /
 *   isTextEntryControl / findTextEntryControl / refuseFocusReveal /
 *   NON_TEXT_INPUT_TYPES / KEYBOARD_EPSILON
 * @position 全库唯一的软键盘高度事实源（ADR-6）：每个 window 只有一组监听器，
 *   无论多少组件订阅；其它 composable / 组件不得自行监听 visualViewport 读键盘。
 *
 * 全局 focus、blur、resize 与触摸计数复用 inputStream。visualViewport 直接提供其
 * 独立的 resize / scroll 上报，手势导致的 pan 与浏览器 reveal 分开判定。
 */

import {getTouches, subscribeInput} from '../utils/inputStream';
import {sharedWeakMap} from '../utils/sharedRealm';
import {containsAlongFlatTree, deepActiveElement} from './flatTree';
import {matchesMediaQuery} from './mediaQuery';
import {layoutViewportHeight} from './layoutViewport';
import {isElement, isHTMLElement, isNode} from './nodeType';

// 小于该值的缺口是舍入，不是键盘。
export const KEYBOARD_EPSILON = 1;

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
// Reduce Motion 下 Chrome 把一次 hide 报成几次「仍然更矮的键盘」；每步等待更矮的
// 下一次上报。长于 Gboard 整个 hide（167ms）。
const HIDE_STEP_WAIT_MS = 300;
// 一次 hide 的所有步骤最多等这么久。
const HIDE_STEP_LIMIT_MS = 1000;

/** 这些 `<input type>` 不唤出文本键盘，也不算文本输入控件。 */
export const NON_TEXT_INPUT_TYPES: ReadonlySet<string> = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'hidden',
  'image',
  'radio',
  'range',
  'reset',
  'submit',
]);

/**
 * 该 window 是否可测量软键盘：顶层 document 且有 visualViewport。由能力
 * （而非 UA / 指针类型）决定。桌面浏览器的 visualViewport 不会因键盘收缩，
 * 因此读数为 0；iframe 内恒为 0；`interactive-widget=resizes-content` 时布局
 * 视口随键盘收缩，读数同样是 0（由浏览器自己腾出空间）。
 */
export function isKeyboardMeasurable(win: Window): boolean {
  return win.visualViewport != null && win.self === win.top;
}

/**
 * 软键盘盖住布局视口的高度，CSS px。未弹出、捏合缩放、或
 * `isKeyboardMeasurable` 为 false 时为 0。
 */
export function measureKeyboardHeight(win: Window): number {
  const viewport = win.visualViewport;
  if (viewport == null || !isKeyboardMeasurable(win)) {
    return 0;
  }
  const height = layoutViewportHeight(win) - viewport.height * (viewport.scale ?? 1);
  return height > KEYBOARD_EPSILON ? Math.round(height * 100) / 100 : 0;
}

/** 键盘模块的一次上报，按 window 触发顺序送达。 */
export type KeyboardHeightEvent =
  | {
      /** visualViewport 或 window 的尺寸 / 位置变化。 */
      type: 'viewport';
      /** 本次上报之后的键盘高度。 */
      height: number;
      /** 事件时间（document timeline）。 */
      timeStamp: number;
    }
  | {
      /** 焦点移入（focusin）/ 移出（focusout）`target`。 */
      type: 'focusin' | 'focusout';
      height: number;
      timeStamp: number;
      target: EventTarget | null;
      relatedTarget: EventTarget | null;
    };

interface KeyboardStore {
  height: number;
  startsAtHide: number | null;
  listeners: Set<(event: KeyboardHeightEvent) => void>;
  /** 额外要求 focus 上报的订阅者（keyboardLayoutGuide）。 */
  focusListeners: Set<(event: KeyboardHeightEvent) => void>;
  detach: (() => void) | null;
  detachFocus: (() => void) | null;
}

const stores = sharedWeakMap<Window, KeyboardStore>('keyboard/keyboard-height/stores', 2);
// WeakMap 不可迭代；reset 需要逐个 detach，所以另存一份 window 引用。
const storeWindows = new Set<Window>();

function storeOf(win: Window): KeyboardStore {
  let store = stores.get(win);
  if (store == null) {
    store = {
      height: 0,
      startsAtHide: null,
      listeners: new Set(),
      focusListeners: new Set(),
      detach: null,
      detachFocus: null,
    };
    stores.set(win, store);
  }
  return store;
}

/** 该 window 是否有 VirtualKeyboard API（Chrome on Android）。仅有能力的判定。 */
export function hasVirtualKeyboard(win: Window): boolean {
  return 'virtualKeyboard' in win.navigator;
}

// Reduce Motion 下 Chrome 的一次 hide 步骤？
function isHideStep(win: Window, shown: number, height: number): boolean {
  return (
    height > KEYBOARD_EPSILON &&
    height < shown - KEYBOARD_EPSILON &&
    hasVirtualKeyboard(win) &&
    matchesMediaQuery(win, REDUCED_MOTION_QUERY)
  );
}

function attach(win: Window, store: KeyboardStore): () => void {
  const viewport = win.visualViewport;
  store.height = measureKeyboardHeight(win);
  // 等待 hide 步骤时设置：store 保留已上报高度，所有读者只在键盘静止后布局一次。
  let stepTimer: ReturnType<typeof setTimeout> | null = null;
  let stepHeight = 0;
  let stepLimit = 0;

  const deliver = (height: number, timeStamp: number): void => {
    if (store.height > KEYBOARD_EPSILON && height <= KEYBOARD_EPSILON) {
      store.startsAtHide = getTouches(win).starts;
    }
    store.height = height;
    const report: KeyboardHeightEvent = {type: 'viewport', height, timeStamp};
    for (const listener of [...store.listeners]) {
      listener(report);
    }
  };

  const onViewport = (event: Event): void => {
    const height = measureKeyboardHeight(win);
    if (isHideStep(win, store.height, height)) {
      // 同一高度的再次上报（pan）不打断等待。
      if (stepTimer != null && Math.abs(height - stepHeight) < KEYBOARD_EPSILON) {
        return;
      }
      const now = win.performance.now();
      if (stepTimer == null) {
        stepLimit = now + HIDE_STEP_LIMIT_MS;
      } else {
        clearTimeout(stepTimer);
      }
      stepHeight = height;
      // 「键盘已消失」的上报、回到更高、或安静期结束这次等待。
      stepTimer = setTimeout(
        () => {
          stepTimer = null;
          deliver(measureKeyboardHeight(win), win.performance.now());
        },
        Math.min(HIDE_STEP_WAIT_MS, stepLimit - now),
      );
      return;
    }
    if (stepTimer != null) {
      clearTimeout(stepTimer);
      stepTimer = null;
    }
    deliver(height, event.timeStamp);
  };

  viewport?.addEventListener('resize', onViewport);
  viewport?.addEventListener('scroll', onViewport);
  // 只接受 window 自身的 resize（target 是 window，不是某个节点）。
  const stopResize = subscribeInput(win, 'resize', event => {
    if (!isNode(event.target)) onViewport(event);
  });
  return () => {
    if (stepTimer != null) {
      clearTimeout(stepTimer);
      stepTimer = null;
    }
    viewport?.removeEventListener('resize', onViewport);
    viewport?.removeEventListener('scroll', onViewport);
    stopResize();
  };
}

// focus 上报只在有订阅者需要时监听（视野读者不装 focus 监听）。
function attachFocus(win: Window, store: KeyboardStore): () => void {
  const onFocus = (event: FocusEvent): void => {
    const report: KeyboardHeightEvent = {
      type: event.type === 'focusin' ? 'focusin' : 'focusout',
      height: store.height,
      timeStamp: event.timeStamp,
      target: event.target,
      relatedTarget: event.relatedTarget,
    };
    for (const listener of [...store.focusListeners]) {
      listener(report);
    }
  };
  const stopFocusIn = subscribeInput(win, 'focusin', onFocus);
  const stopFocusOut = subscribeInput(win, 'focusout', onFocus);
  return () => {
    stopFocusIn();
    stopFocusOut();
  };
}

/**
 * 订阅 `win` 的每次键盘上报，直到调用返回的取消函数。所有订阅者共享同一组
 * 监听器；focus 监听只在该调用方要求时存在。
 *
 * @example
 * ```ts
 * const stop = subscribeKeyboardHeight(window, event => {
 *   if (event.type === 'viewport') layout(event.height);
 * });
 * ```
 */
export function subscribeKeyboardHeight(
  win: Window,
  listener: (event: KeyboardHeightEvent) => void,
  {focus = false}: {focus?: boolean} = {},
): () => void {
  const store = storeOf(win);
  storeWindows.add(win);
  store.listeners.add(listener);
  if (store.detach == null) {
    store.detach = attach(win, store);
  }
  if (focus) {
    store.focusListeners.add(listener);
    if (store.detachFocus == null) {
      store.detachFocus = attachFocus(win, store);
    }
  }
  return () => {
    store.listeners.delete(listener);
    if (focus) {
      store.focusListeners.delete(listener);
      if (store.focusListeners.size === 0 && store.detachFocus != null) {
        store.detachFocus();
        store.detachFocus = null;
      }
    }
    if (store.listeners.size === 0 && store.detach != null) {
      store.detach();
      store.detach = null;
      storeWindows.delete(win);
    }
  };
}

/**
 * `win` 当前的键盘高度。模块在监听时返回上次上报测得的高度（所有读者共享一次
 * 布局读取）；尚无监听者时现场测量。
 */
export function getKeyboardHeight(win: Window): number {
  const store = stores.get(win);
  return store?.detach != null ? store.height : measureKeyboardHeight(win);
}

/**
 * `element` 获得焦点是否唤出「打字」键盘。`inputmode="none"` 的控件不算。
 */
export function isTextEntryControl(element: Element | null): element is HTMLElement {
  if (!isHTMLElement(element) || element.getAttribute('inputmode') === 'none') {
    return false;
  }
  if (element.localName === 'textarea') {
    const textArea = element as HTMLTextAreaElement;
    return !textArea.disabled && !textArea.readOnly;
  }
  if (element.localName === 'input') {
    const input = element as HTMLInputElement;
    return (
      !input.disabled &&
      !input.readOnly &&
      !NON_TEXT_INPUT_TYPES.has((input.getAttribute('type') ?? 'text').toLowerCase())
    );
  }
  return element.matches('[contenteditable]:not([contenteditable="false"])');
}

/** `container` 内、`target` 本身或它标注的文本输入控件。 */
export function findTextEntryControl(
  target: EventTarget | null,
  container: HTMLElement,
): HTMLElement | null {
  if (!isElement(target)) {
    return null;
  }
  const direct = target.closest(
    'input, textarea, [contenteditable]:not([contenteditable="false"])',
  );
  if (containsAlongFlatTree(container, direct) && isTextEntryControl(direct)) {
    return direct;
  }
  const label = target.closest('label');
  const control = isHTMLElement(label) ? label.control : null;
  return containsAlongFlatTree(container, control) && isTextEntryControl(control) ? control : null;
}

/** refuseFocusReveal 的调用方规则。 */
export interface RefuseFocusRevealOptions {
  /** 是否现在接管，每次 blur 都检查。 */
  isActive?: () => boolean;
  /** 该次焦点移动的目标控件，本调用方接管时返回它。 */
  claim: (destination: EventTarget | null) => HTMLElement | null;
  /** 焦点移向空（键盘的 Done）：停放焦点。 */
  park?: (origin: EventTarget | null) => void;
}

// 每个 document 一个共享 blur 订阅，服务所有 refuseFocusReveal 调用方。
const focusTakeovers = sharedWeakMap<
  Document,
  {
    stop: () => void;
    callers: Set<(event: FocusEvent) => void>;
  }
>('keyboard/keyboard-height/focus-takeovers', 1);

/**
 * 把 `claim` 接受的焦点移动用 `preventScroll` 送达，浏览器因此不会自行滚动页面
 * 去 reveal 目标。调用返回的函数时停止。
 *
 * 浏览器在自身的 focus 步骤之前、以捕获阶段派发 `blur`，`blur.relatedTarget`
 * 指出目标；在那里以 preventScroll 聚焦它，浏览器随后的步骤发现元素已激活，
 * 不再派发事件、也不 reveal。
 */
export function refuseFocusReveal(
  doc: Document,
  {isActive, claim, park}: RefuseFocusRevealOptions,
): () => void {
  const onBlur = (event: FocusEvent): void => {
    if (isActive != null && !isActive()) {
      return;
    }
    const destination = claim(event.relatedTarget);
    if (destination != null) {
      if (destination !== doc.activeElement) {
        destination.focus({preventScroll: true});
      }
      return;
    }
    if (event.relatedTarget == null) {
      park?.(event.target);
    }
  };
  let shared = focusTakeovers.get(doc);
  if (shared == null) {
    const view = doc.defaultView;
    if (view == null) {
      return () => {};
    }
    const callers = new Set<(event: FocusEvent) => void>();
    // 调用方按加入顺序收到同一次 blur；期间被移除的调用方不再收到。
    const listener = (event: FocusEvent): void => {
      for (const caller of [...callers]) {
        if (callers.has(caller)) {
          caller(event);
        }
      }
    };
    // `blur` 不冒泡：只有捕获阶段能听到每一次，且早于浏览器自己的 focus 步骤。
    const stop = subscribeInput(view, 'blur', event => {
      if (isNode(event.target)) listener(event);
    });
    shared = {stop, callers};
    focusTakeovers.set(doc, shared);
  }
  shared.callers.add(onBlur);
  return () => {
    const current = focusTakeovers.get(doc);
    if (current == null || !current.callers.delete(onBlur)) {
      return;
    }
    if (current.callers.size === 0) {
      current.stop();
      focusTakeovers.delete(doc);
    }
  };
}

/**
 * 仅测试用：`doc` 里通过共享订阅接管焦点 reveal 的调用方数量。
 * @internal
 */
export function __focusTakeoverCallersForTest(doc: Document): number {
  return focusTakeovers.get(doc)?.callers.size ?? 0;
}

/** 仅测试用：注销全部键盘监听并清空记录。 */
export function __resetKeyboardHeightForTest(): void {
  for (const win of storeWindows) {
    const store = stores.get(win);
    if (store == null) {
      continue;
    }
    store.detach?.();
    store.detachFocus?.();
    store.detach = null;
    store.detachFocus = null;
    store.listeners.clear();
    store.focusListeners.clear();
    store.height = 0;
    stores.delete(win);
  }
  storeWindows.clear();
}

/**
 * Whether a finger is on `win`'s screen, from the input stream's count. A
 * finger that was down at the keyboard's last hide counts no more until a
 * touch starts. A touch whose target leaves the page ends at a node the
 * window never hears.
 */
export function isFingerOnScreen(win: Window): boolean {
  const startsAtHide = stores.get(win)?.startsAtHide;
  const touches = getTouches(win);
  return (
    touches.fingers > 0 &&
    (startsAtHide == null || touches.starts !== startsAtHide)
  );
}

/** The caller's rules for watchRevealPan. */
export interface WatchRevealPanOptions {
  /** Whether the focused field is the caller's to keep in view. */
  owns: (focused: HTMLElement) => boolean;
  /** Called on every touch start, which ends the watch for the report. */
  onTouch?: () => void;
  /**
   * Whether a document scroll can be part of the browser's reveal, which
   * `putBack` then scrolls back too. Set it for a fixed field in Chrome on
   * Android. Its reveal centres the field's document position, then pans as far
   * as the keyboard's room allows. Only a match counts. Keep it false where
   * Safari runs: it carries out an app's document scroll as an offset.
   */
  documentScrollIsReveal?: boolean;
}

/** A watch for the browser's own reveal pan (see watchRevealPan). */
export interface RevealPanWatch {
  /** A report changed the keyboard's height: remember where everything sat. */
  report: () => void;
  /** Whether the visual viewport has since moved down as a reveal pan. */
  isRevealPan: (height: number) => boolean;
  /**
   * Pans the visual viewport back to where it sat at the report, without
   * scrolling the document. It scrolls `anchor` into view, an element fixed at
   * the layout viewport's top, or else a probe fixed where the viewport sat.
   * With `documentScrollIsReveal`, it first scrolls the document back too.
   */
  putBack: (anchor?: Element | null) => void;
  /** Ends the watch; the shared touch subscription goes with the last watch. */
  stop: () => void;
}

// One shared touch subscription per document serves every reveal-pan watch
// in it, so no instance adds a listener. The first watch adds it, and the
// last removes it.
const touchStartWatches = sharedWeakMap<
  Document,
  {stop: () => void; watches: Set<() => void>}
>('keyboard/keyboard-height/touch-start-watches', 1);

function watchTouchStarts(doc: Document, onTouchStart: () => void): () => void {
  let shared = touchStartWatches.get(doc);
  if (shared == null) {
    const view = doc.defaultView;
    if (view == null) {
      return () => {};
    }
    const watches = new Set<() => void>();
    const stopStarts = subscribeInput(view, 'touchstart', () => {
      for (const watch of [...watches]) {
        watch();
      }
    });
    // Heard so the stream counts the fingers on the screen (isFingerOnScreen).
    const stopEnds = subscribeInput(view, 'touchend', () => {});
    const stopCancels = subscribeInput(view, 'touchcancel', () => {});
    shared = {
      stop: () => {
        stopStarts();
        stopEnds();
        stopCancels();
      },
      watches,
    };
    touchStartWatches.set(doc, shared);
  }
  shared.watches.add(onTouchStart);
  return () => {
    const current = touchStartWatches.get(doc);
    if (current == null || !current.watches.delete(onTouchStart)) {
      return;
    }
    if (current.watches.size === 0) {
      current.stop();
      touchStartWatches.delete(doc);
    }
  };
}

/**
 * Some browsers reveal a focused field themselves, after the keyboard's
 * report, by panning the visual viewport to it while the keyboard still
 * covers it. Firefox for Android pans 54 to 143 ms after the report. Chrome
 * on Android animates a pan of the keyboard's whole height from about 100 to
 * 170 ms after it. The page gets no frame until that pan ends. Such a pan
 * moves the visual viewport down within the
 * layout viewport. Since the report there is no touch, document scroll or
 * zoom, and a text field the caller owns has focus. In Chrome, a reveal of a
 * field in a fixed container also scrolls the document first. The watch reads
 * the behavior, never the user agent. The caller lands its field itself and
 * puts the pan back. Every keyboard-aware surface can use it.
 *
 * @example
 * ```
 * const watch = watchRevealPan(window, {owns: field => region.contains(field)});
 * // On a report that changes the height: watch.report();
 * // On any later report: if (watch.isRevealPan(height)) watch.putBack();
 * ```
 */
export function watchRevealPan(
  win: Window,
  {owns, onTouch, documentScrollIsReveal = false}: WatchRevealPanOptions,
): RevealPanWatch {
  const doc = win.document;
  let atReport: {x: number; y: number; top: number; scale: number} | null =
    null;
  let touchedSinceReport = false;
  // Whether a scroll is Chrome's reveal. It is decided once per report and
  // after each put-back, so later scrolls read no layout.
  let isChromeReveal: boolean | null = null;
  const stopTouchStarts = watchTouchStarts(doc, () => {
    touchedSinceReport = true;
    onTouch?.();
  });
  return {
    report: () => {
      const viewport = win.visualViewport;
      atReport =
        viewport == null
          ? null
          : {
              x: win.scrollX,
              y: win.scrollY,
              top: viewport.offsetTop,
              scale: viewport.scale,
            };
      // A report while a finger is down, as when Firefox's toolbar hides in
      // a drag, leaves that drag's pan to the person.
      touchedSinceReport = isFingerOnScreen(win);
      isChromeReveal = null;
    },
    isRevealPan: height => {
      const viewport = win.visualViewport;
      const focused = deepActiveElement(doc);
      return (
        viewport != null &&
        atReport != null &&
        !touchedSinceReport &&
        height > 0 &&
        viewport.offsetTop > atReport.top &&
        viewport.scale === atReport.scale &&
        isTextEntryControl(focused) &&
        owns(focused) &&
        ((win.scrollX === atReport.x && win.scrollY === atReport.y) ||
          (documentScrollIsReveal &&
            (isChromeReveal ??= isCentringReveal(
              win,
              viewport,
              focused,
              atReport,
            ))))
      );
    },
    putBack: anchor => {
      isChromeReveal = null;
      const options: ScrollIntoViewOptions = {
        block: 'start',
        inline: 'nearest',
        behavior: 'instant',
      };
      if (
        documentScrollIsReveal &&
        atReport != null &&
        (win.scrollX !== atReport.x || win.scrollY !== atReport.y)
      ) {
        win.scrollTo({
          left: atReport.x,
          top: atReport.y,
          behavior: 'instant',
        });
      }
      if (anchor?.isConnected && typeof anchor.scrollIntoView === 'function') {
        anchor.scrollIntoView(options);
        return;
      }
      panVisualViewportTo(win, atReport?.top ?? 0);
    },
    stop: stopTouchStarts,
  };
}

// How far a scroll or a pan may sit from Chrome's reveal: rounding.
const CENTRING_SLACK_PX = 2;

// Whether the scroll and the pan since the report match Chrome's reveal of a
// fixed `field` (documentScrollIsReveal), not an app's scroll elsewhere.
function isCentringReveal(
  win: Window,
  viewport: VisualViewport,
  field: HTMLElement,
  atReport: {x: number; y: number},
): boolean {
  const box = field.getBoundingClientRect();
  const centring = (box.top + box.bottom) / 2 - viewport.height / 2;
  const root = win.document.scrollingElement ?? win.document.documentElement;
  const range = root.scrollHeight - root.clientHeight;
  const room = layoutViewportHeight(win) - viewport.height;
  const scroll = Math.min(range, Math.max(0, atReport.y + centring));
  const pan = Math.min(room, Math.max(0, centring));
  return (
    win.scrollX === atReport.x &&
    Math.abs(win.scrollY - scroll) <= CENTRING_SLACK_PX &&
    Math.abs(viewport.offsetTop - pan) <= CENTRING_SLACK_PX
  );
}

/**
 * Pans the visual viewport so its top sits `top` CSS px down the layout
 * viewport, without scrolling the document. A probe fixed there is scrolled
 * into view. In Chrome for Android this pans the visual viewport. In Firefox
 * for Android it pans nothing where the page has no scroll range. The pan
 * reaches the room the keyboard takes, which a document scroll cannot.
 *
 * @example
 * ```
 * panVisualViewportTo(window, window.visualViewport.offsetTop + 120);
 * ```
 */
export function panVisualViewportTo(win: Window, top: number): void {
  const doc = win.document;
  const probe = doc.createElement('div');
  probe.style.position = 'fixed';
  probe.style.left = '0';
  probe.style.top = `${top}px`;
  probe.style.width = '1px';
  probe.style.height = '1px';
  probe.style.visibility = 'hidden';
  probe.style.pointerEvents = 'none';
  (doc.body ?? doc.documentElement).append(probe);
  probe.scrollIntoView?.({
    block: 'start',
    inline: 'nearest',
    behavior: 'instant',
  });
  probe.remove();
}

