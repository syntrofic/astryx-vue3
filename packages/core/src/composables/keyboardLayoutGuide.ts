// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/keyboard/keyboardLayoutGuide.ts

/**
 * @file keyboardLayoutGuide.ts
 * @input 键盘模块的上报（subscribeKeyboardHeight）与 createKeyboardModel
 * @output getKeyboardLayoutGuide（每个 window 一个 guide）、bringsUpKeyboard、
 *   hidesField、keyboardProfileOf、KeyboardLayoutGuide 类型
 * @position 网页版的 UIKeyboardLayoutGuide：软件键盘盖住布局视口的哪里、
 *   如何移动。触摸呈现层用它给「跟随键盘的动画」定时。内部模块。
 *
 * 语义差异（Vue 版）：官方 `utils/sharedRealm` 的跨副本共享替换为模块级
 * WeakMap（同一 bundle 只加载一份）；其余状态机逐行一致。
 */

import {
  getKeyboardHeight,
  hasVirtualKeyboard,
  isTextEntryControl,
  subscribeKeyboardHeight,
  type KeyboardHeightEvent,
} from './keyboardHeight';
import {
  createKeyboardModel,
  type KeyboardModel,
  type KeyboardProfile,
  type KeyboardTransition,
} from './keyboardModel';

/**
 * guide 读取哪套键盘节奏：有 VirtualKeyboard API 的浏览器为 `chromium`，
 * 否则 null（没有 surface 骑 guide）。这是能力判定，不是 UA 判定。
 */
export function keyboardProfileOf(win: Window): KeyboardProfile | null {
  return hasVirtualKeyboard(win) ? 'chromium' : null;
}

/** 一个 window 的键盘布局 guide。 */
export interface KeyboardLayoutGuide {
  /** 键盘静止（或正在前往）的 inset，CSS px。 */
  readonly inset: number;
  /** 最新 transition。 */
  readonly transition: KeyboardTransition;
  /** `time`（默认现在）时呈现的 inset，CSS px。 */
  presentation(time?: number): number;
  /** 每次 transition 时、在揭示它的事件内调用 listener，直到调用返回的取消函数。 */
  subscribe(listener: (transition: KeyboardTransition) => void): () => void;
  /** guide 读取的键盘节奏（keyboardProfileOf）。 */
  readonly profile: KeyboardProfile | null;
}

// 在推断 transition 结束之后再等这么久才核对。
const VERIFY_SLACK_MS = 150;
// 焦点落到新控件后的这段时间内，Chrome 可能先把键盘报成消失（实测 50ms 内回来）。
const FOCUS_HANDOFF_MS = 150;

// Chrome on Android 用页面之上的 picker 取代键盘的控件。
const PICKER_INPUT_TYPES = new Set(['date', 'datetime-local', 'month', 'time', 'week']);

/**
 * 聚焦 `target` 是否唤出软件键盘（或代替键盘的输入视图，如 select 的 picker）。
 */
export function bringsUpKeyboard(target: EventTarget | null): boolean {
  const element = target instanceof Element ? target : null;
  return (
    isTextEntryControl(element) ||
    (element instanceof HTMLSelectElement && !element.disabled)
  );
}

// `target` 是否为 select / date / time 控件（Chrome on Android 用页面之上的 picker 编辑）。
function opensPickerOverPage(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  if (element == null || element.nodeType !== 1) {
    return false;
  }
  return (
    element.tagName === 'SELECT' ||
    (element.tagName === 'INPUT' && PICKER_INPUT_TYPES.has((element as HTMLInputElement).type))
  );
}

/**
 * `target` 能否藏住页面看不见的输入控件：iframe、开放的 shadow host、
 * custom element。焦点落在里面时 `document.activeElement` 停在该元素上。
 */
export function hidesField(target: Element): boolean {
  return (
    target.tagName === 'IFRAME' ||
    target.tagName === 'FRAME' ||
    target.tagName === 'OBJECT' ||
    target.tagName === 'EMBED' ||
    target.shadowRoot != null ||
    target.tagName.includes('-')
  );
}

const guides = new WeakMap<Window, KeyboardLayoutGuide>();
// WeakMap 不可枚举；测试 reset 需要逐个清理，另存 window 引用。
const guideWindows = new Set<Window>();

/**
 * 仅测试用：注销所有 window 的 guide（清理泄漏的订阅与计时器）。不是运行时 API。
 * @internal
 */
export function __resetKeyboardLayoutGuidesForTest(): void {
  for (const win of guideWindows) {
    const guide = guides.get(win) as
      | (KeyboardLayoutGuide & {__resetForTest?: () => void})
      | undefined;
    guide?.__resetForTest?.();
    guides.delete(win);
  }
  guideWindows.clear();
}

/**
 * 该 window 的键盘布局 guide，首次使用时创建。
 *
 * 一个 window 一个 guide；只在有订阅者时才订阅键盘模块。它自己不装监听、
 * 不做测量，只把模块上报、键盘高度与「开始 hide 的焦点变化」喂给 model，
 * 再把 transition 交给订阅者。它增加的是时序：show 何时开始、blur 预测的 hide
 * 何时开始、期间的运动。布局本身只跟随键盘高度；guide 只给可选的 ride 定时。
 */
export function getKeyboardLayoutGuide(win: Window): KeyboardLayoutGuide {
  let guide = guides.get(win);
  if (guide == null) {
    guide = createGuide(win);
    guides.set(win, guide);
    guideWindows.add(win);
  }
  return guide;
}

function createGuide(win: Window): KeyboardLayoutGuide {
  const listeners = new Set<(transition: KeyboardTransition) => void>();
  let profile = keyboardProfileOf(win);
  let model: KeyboardModel = createKeyboardModel(getKeyboardHeight(win));
  let verifyTimer: ReturnType<typeof setTimeout> | null = null;
  let detach: (() => void) | null = null;

  // 聚焦 `target` 是否把输入视图留在键盘的位置。iOS 上 select / date / time
  // 的 picker 取代键盘；Chrome on Android 把 picker 开在页面之上、键盘消失。
  const keepsInputView = (target: EventTarget | null): boolean =>
    bringsUpKeyboard(target) && !(profile === 'chromium' && opensPickerOverPage(target));

  // blur 预测的 hide 是否正在进行、且没有能撑住键盘的焦点。此后只认 Chrome
  // 「键盘已消失」的上报。
  const awaitsHide = (): boolean => {
    const active = win.document.activeElement;
    return (
      model.transition.kind === 'hide' &&
      model.transition.predicted &&
      !keepsInputView(active) &&
      !(active != null && hidesField(active))
    );
  };

  const publish = (transition: KeyboardTransition | null): void => {
    if (transition == null) {
      return;
    }
    if (transition.predicted) {
      scheduleVerify(transition);
    }
    for (const listener of [...listeners]) {
      listener(transition);
    }
  };

  const scheduleVerify = (transition: KeyboardTransition): void => {
    if (verifyTimer != null) {
      clearTimeout(verifyTimer);
    }
    const due = transition.start + (transition.curve?.durationMs ?? 0) + VERIFY_SLACK_MS;
    verifyTimer = setTimeout(
      () => {
        verifyTimer = null;
        const inset = getKeyboardHeight(win);
        if (inset != null && inset > 0.5 && awaitsHide()) {
          return;
        }
        publish(model.verify(inset, win.performance.now()));
      },
      // 夹取到合理上限：异常时间戳（如测试环境的事件 timeStamp 是 epoch）不会
      // 溢出 Node/浏览器的 32 位 setTimeout。
      Math.min(60_000, Math.max(0, due - win.performance.now())),
    );
  };

  const attach = (): (() => void) => {
    profile = keyboardProfileOf(win);
    model = createKeyboardModel(getKeyboardHeight(win));
    // 会唤出键盘的控件最近一次获得焦点的时刻。
    let keyboardFocusAt = -Infinity;
    let handoffTimer: ReturnType<typeof setTimeout> | null = null;

    const report = (height: number, time: number): KeyboardTransition | null => {
      if (handoffTimer != null) {
        clearTimeout(handoffTimer);
        handoffTimer = null;
      }
      const settled = keyboardFocusAt + FOCUS_HANDOFF_MS;
      if (
        profile === 'chromium' &&
        height < 0.5 &&
        model.inset >= 0.5 &&
        time < settled &&
        keepsInputView(win.document.activeElement)
      ) {
        // 焦点刚移到另一个控件：Chrome 先把键盘报消失、再报回来。等移动
        // 稳定后再相信键盘的实际状态。
        handoffTimer = setTimeout(
          () => {
            handoffTimer = null;
            publish(model.report(getKeyboardHeight(win), settled));
          },
          // 与 verify 定时器同一夹取：异常时间戳不溢出 32 位 setTimeout。
          Math.min(60_000, Math.max(0, settled - time)),
        );
        return null;
      }
      if (height > 0.5 && awaitsHide()) {
        return null;
      }
      return model.report(height, time);
    };

    const onReport = (event: KeyboardHeightEvent): void => {
      if (event.type === 'viewport') {
        publish(report(event.height, event.timeStamp));
      } else if (event.type === 'focusin') {
        if (keepsInputView(event.target)) {
          keyboardFocusAt = event.timeStamp;
          publish(model.focused(event.timeStamp));
        }
      } else if (keepsInputView(event.target) && !keepsInputView(event.relatedTarget)) {
        publish(model.blurred(event.timeStamp));
      }
    };

    const unsubscribe = subscribeKeyboardHeight(win, onReport, {focus: true});
    return () => {
      unsubscribe();
      if (handoffTimer != null) {
        clearTimeout(handoffTimer);
        handoffTimer = null;
      }
      if (verifyTimer != null) {
        clearTimeout(verifyTimer);
        verifyTimer = null;
      }
    };
  };

  const result: KeyboardLayoutGuide & {__resetForTest: () => void} = {
    __resetForTest() {
      listeners.clear();
      if (detach != null) {
        detach();
        detach = null;
      }
      if (verifyTimer != null) {
        clearTimeout(verifyTimer);
        verifyTimer = null;
      }
      model = createKeyboardModel(0);
    },
    get profile() {
      return profile;
    },
    get inset() {
      return model.inset;
    },
    get transition() {
      return model.transition;
    },
    presentation(time = win.performance.now()) {
      return model.presentation(time);
    },
    subscribe(listener) {
      listeners.add(listener);
      if (detach == null) {
        detach = attach();
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0 && detach != null) {
          detach();
          detach = null;
        }
      };
    },
  };
  return result;
}
