// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file keyboard.test.ts
 * @output 软键盘模块（visualViewport 监听 / inset 计算 / layout guide / 焦点路由）
 *   的 jsdom 单测：用 stub 的 visualViewport 模拟键盘开合。
 */

import {afterEach, describe, expect, it} from 'vitest';
import {
  KEYBOARD_EPSILON,
  __focusTakeoverCallersForTest,
  __resetKeyboardHeightForTest,
  findTextEntryControl,
  getKeyboardHeight,
  isKeyboardMeasurable,
  isTextEntryControl,
  measureKeyboardHeight,
  refuseFocusReveal,
  subscribeKeyboardHeight,
  type KeyboardHeightEvent,
} from './keyboardHeight';
import {
  getKeyboardLayoutGuide,
  keyboardProfileOf,
} from './keyboardLayoutGuide';
import {createKeyboardModel} from './keyboardModel';
import {__resetLayoutViewportForTest, layoutViewportHeight} from './layoutViewport';
import {distanceIntoBand} from './revealBand';

interface ViewportStub {
  height: number;
  width: number;
  scale: number;
  offsetTop: number;
  offsetLeft: number;
  pageTop: number;
  pageLeft: number;
  listeners: Map<string, Set<(event: Event) => void>>;
  addEventListener(type: string, listener: (event: Event) => void): void;
  removeEventListener(type: string, listener: (event: Event) => void): void;
}

interface Stub {
  viewport: ViewportStub;
  setHeight(height: number): void;
  fire(type?: 'resize' | 'scroll'): void;
  listenerCount(type: string): number;
  restore(): void;
}

function stubVisualViewport({
  height = 800,
  innerHeight = 800,
  width = 400,
  innerWidth = 400,
  scale = 1,
}: {
  height?: number;
  innerHeight?: number;
  width?: number;
  innerWidth?: number;
  scale?: number;
} = {}): Stub {
  const listeners = new Map<string, Set<(event: Event) => void>>();
  const viewport: ViewportStub = {
    height,
    width,
    scale,
    offsetTop: 0,
    offsetLeft: 0,
    pageTop: 0,
    pageLeft: 0,
    listeners,
    addEventListener(type, listener) {
      let set = listeners.get(type);
      if (set == null) {
        set = new Set();
        listeners.set(type, set);
      }
      set.add(listener);
    },
    removeEventListener(type, listener) {
      listeners.get(type)?.delete(listener);
    },
  };
  Object.defineProperty(window, 'visualViewport', {configurable: true, value: viewport});
  Object.defineProperty(window, 'innerHeight', {configurable: true, value: innerHeight});
  Object.defineProperty(window, 'innerWidth', {configurable: true, value: innerWidth});
  return {
    viewport,
    setHeight(next) {
      viewport.height = next;
    },
    fire(type = 'resize') {
      for (const listener of [...(listeners.get(type) ?? [])]) {
        listener(new Event(type));
      }
    },
    listenerCount(type) {
      return listeners.get(type)?.size ?? 0;
    },
    restore() {
      delete (window as unknown as {visualViewport?: unknown}).visualViewport;
      restoreWindowSize();
    },
  };
}

let activeStub: Stub | null = null;
// jsdom 的 innerHeight / innerWidth 是原型 getter；stub 前先记住原值以便恢复。
const ORIGINAL_INNER_HEIGHT = window.innerHeight;
const ORIGINAL_INNER_WIDTH = window.innerWidth;

function restoreWindowSize(): void {
  Object.defineProperty(window, 'innerHeight', {
    configurable: true,
    value: ORIGINAL_INNER_HEIGHT,
  });
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    value: ORIGINAL_INNER_WIDTH,
  });
}

afterEach(() => {
  __resetKeyboardHeightForTest();
  __resetLayoutViewportForTest();
  activeStub?.restore();
  activeStub = null;
});

describe('keyboardHeight — measure / layout viewport', () => {
  it('没有 visualViewport 的 window 不可测量，高度为 0', () => {
    // jsdom 默认没有 visualViewport。
    expect(isKeyboardMeasurable(window)).toBe(false);
    expect(measureKeyboardHeight(window)).toBe(0);
    activeStub = stubVisualViewport();
    expect(isKeyboardMeasurable(window)).toBe(true);
    activeStub.setHeight(500);
    expect(measureKeyboardHeight(window)).toBe(300);
  });

  it('键盘高度 = 布局视口高 - visualViewport 高 * scale', () => {
    activeStub = stubVisualViewport({height: 800, innerHeight: 800, width: 400, innerWidth: 400});
    expect(layoutViewportHeight(window)).toBe(800);
    expect(measureKeyboardHeight(window)).toBe(0);

    activeStub.setHeight(500);
    expect(measureKeyboardHeight(window)).toBe(300);
    activeStub.setHeight(799.5);
    expect(measureKeyboardHeight(window)).toBe(0); // KEYBOARD_EPSILON 以内是舍入
  });

  it('捏合缩放时换算回布局 px（WebKit innerHeight 在缩放 px）', () => {
    activeStub = stubVisualViewport({
      height: 536,
      innerHeight: 536,
      width: 302,
      innerWidth: 302,
      scale: 1.33,
    });
    // innerWidth 与 visualViewport.width 相等 → innerHeight * scale。
    expect(layoutViewportHeight(window)).toBeCloseTo(536 * 1.33, 4);
    expect(measureKeyboardHeight(window)).toBe(0);
  });
});

describe('keyboardHeight — 订阅（一个 window 一组监听器）', () => {
  it('键盘开合上报 height，所有订阅者共享监听器', () => {
    activeStub = stubVisualViewport({height: 800, innerHeight: 800, width: 400, innerWidth: 400});
    const events: KeyboardHeightEvent[] = [];
    const stopA = subscribeKeyboardHeight(window, event => events.push(event));
    const stopB = subscribeKeyboardHeight(window, event => events.push(event));
    expect(getKeyboardHeight(window)).toBe(0);
    expect(activeStub.listenerCount('resize')).toBe(1);

    activeStub.setHeight(500);
    activeStub.fire();
    expect(getKeyboardHeight(window)).toBe(300);
    expect(events.filter(e => e.type === 'viewport')).toHaveLength(2); // 2 个订阅者各 1 次

    activeStub.setHeight(800);
    activeStub.fire();
    expect(getKeyboardHeight(window)).toBe(0);

    stopA();
    stopB();
    expect(activeStub.listenerCount('resize')).toBe(0);
  });

  it('focus 上报只给要求 focus 的订阅者，且共享一组 focus 监听', () => {
    activeStub = stubVisualViewport({height: 800, innerHeight: 800, width: 400, innerWidth: 400});
    const withFocus: KeyboardHeightEvent[] = [];
    const withoutFocus: KeyboardHeightEvent[] = [];
    const input = document.createElement('input');
    document.body.append(input);
    const stopA = subscribeKeyboardHeight(window, event => withFocus.push(event), {focus: true});
    const stopB = subscribeKeyboardHeight(window, event => withoutFocus.push(event));
    input.dispatchEvent(new FocusEvent('focusin', {bubbles: true}));
    expect(withFocus.filter(e => e.type === 'focusin')).toHaveLength(1);
    expect(withoutFocus.filter(e => e.type === 'focusin')).toHaveLength(0);
    stopA();
    stopB();
    input.remove();
  });
});

describe('keyboardLayoutGuide — transition 推断', () => {
  it('上报键盘弹起得到 show transition，收起得到 hide', () => {
    activeStub = stubVisualViewport({height: 800, innerHeight: 800, width: 400, innerWidth: 400});
    const guide = getKeyboardLayoutGuide(window);
    expect(guide.profile).toBeNull(); // jsdom 没有 VirtualKeyboard API
    expect(keyboardProfileOf(window)).toBeNull();
    const transitions: string[] = [];
    const stop = guide.subscribe(transition => transitions.push(`${transition.kind}:${transition.to}`));

    activeStub.setHeight(500);
    activeStub.fire();
    expect(transitions.at(-1)).toBe('show:300');
    expect(guide.inset).toBe(300);
    // Gboard 曲线：起点回拨、可以读出呈现中的 inset。
    const show = guide.transition;
    expect(show.animated).toBe(true);
    expect(show.curve?.durationMs).toBe(267);
    expect(guide.presentation(show.start)).toBeCloseTo(0, 3);
    expect(guide.presentation(show.start + 267)).toBeCloseTo(300, 3);

    activeStub.setHeight(800);
    activeStub.fire();
    expect(transitions.at(-1)).toBe('hide:0');
    expect(guide.inset).toBe(0);
    stop();
  });

  it('键盘仍在上时换高度（change）立即布局', () => {
    activeStub = stubVisualViewport({height: 500, innerHeight: 800, width: 400, innerWidth: 400});
    const guide = getKeyboardLayoutGuide(window);
    const transitions: string[] = [];
    const stop = guide.subscribe(t => transitions.push(`${t.kind}:${t.from}->${t.to}:${t.animated}`));
    activeStub.setHeight(600); // 键盘从 300 变 200
    activeStub.fire();
    expect(transitions.at(-1)).toBe('change:300->200:false');
    stop();
  });
});

describe('keyboardModel — 纯状态机', () => {
  it('show / hide / blur 预测与确认', () => {
    const model = createKeyboardModel(0);
    const show = model.report(300, 1000);
    expect(show?.kind).toBe('show');
    // 回拨 showReportLagMs（25ms）以接上 Gboard 滑动当前位置。
    expect(show?.start).toBe(975);
    expect(model.presentation(975)).toBeCloseTo(0, 6);
    expect(model.presentation(975 + 267)).toBeCloseTo(300, 6);
    expect(model.inset).toBe(300);

    const hide = model.blurred(2000);
    expect(hide?.kind).toBe('hide');
    expect(hide?.predicted).toBe(true);
    // blur 后 hideAfterBlurMs（16ms）才开始。
    expect(hide?.start).toBe(2016);
    // 焦点回来：hide 掉头成 show。
    const back = model.focused(2050);
    expect(back?.kind).toBe('show');
    expect(back?.to).toBe(300);
    // 确认后 predicted 清除。
    expect(model.report(300, 2400)).toBeNull();
    expect(model.transition.predicted).toBe(false);
  });

  it('没人预测的 hide（Back）从上报起回拨 hideReportLagMs', () => {
    const model = createKeyboardModel(0);
    model.report(300, 1000);
    const hide = model.report(0, 5000);
    expect(hide?.kind).toBe('hide');
    expect(hide?.start).toBe(5000 - 33);
    expect(hide?.predicted).toBe(false);
  });
});

describe('键盘文本输入判定与焦点路由', () => {
  it('isTextEntryControl / findTextEntryControl', () => {
    const input = document.createElement('input');
    const text = document.createElement('textarea');
    const button = document.createElement('input');
    button.type = 'button';
    const none = document.createElement('input');
    none.setAttribute('inputmode', 'none');
    const readOnly = document.createElement('input');
    readOnly.readOnly = true;
    const editable = document.createElement('div');
    editable.setAttribute('contenteditable', 'true');
    const fake = document.createElement('div');
    fake.setAttribute('contenteditable', 'false');

    expect(isTextEntryControl(input)).toBe(true);
    expect(isTextEntryControl(text)).toBe(true);
    expect(isTextEntryControl(button)).toBe(false);
    expect(isTextEntryControl(none)).toBe(false);
    expect(isTextEntryControl(readOnly)).toBe(false);
    expect(isTextEntryControl(editable)).toBe(true);
    expect(isTextEntryControl(fake)).toBe(false);
    expect(isTextEntryControl(null)).toBe(false);

    const container = document.createElement('div');
    container.append(input);
    const label = document.createElement('label');
    label.htmlFor = 'x';
    input.id = 'x';
    container.append(label);
    expect(findTextEntryControl(input, container)).toBe(input);
    expect(findTextEntryControl(label, container)).toBe(input);
    expect(findTextEntryControl(document.createElement('span'), container)).toBeNull();
  });

  it('refuseFocusReveal：preventScroll 送达被接管的焦点，焦点移空时 park', () => {
    const source = document.createElement('input');
    const destination = document.createElement('input');
    const outside = document.createElement('input');
    document.body.append(source, destination, outside);

    const focusCalls: Array<{preventScroll?: boolean}> = [];
    const originalFocus = destination.focus.bind(destination);
    destination.focus = (options?: FocusOptions) => {
      focusCalls.push(options ?? {});
      originalFocus(options);
    };
    let parked = 0;
    const stop = refuseFocusReveal(document, {
      claim: target => (target === destination ? destination : null),
      park: () => {
        parked += 1;
      },
    });
    expect(__focusTakeoverCallersForTest(document)).toBe(1);

    // 捕获阶段的 blur 带着 relatedTarget 指向目标；接管后以 preventScroll 聚焦。
    source.dispatchEvent(new FocusEvent('blur', {bubbles: false, relatedTarget: destination}));
    destination.dispatchEvent(new FocusEvent('blur', {bubbles: false, relatedTarget: null}));
    expect(focusCalls[0]?.preventScroll).toBe(true);
    expect(parked).toBe(1);

    stop();
    expect(__focusTakeoverCallersForTest(document)).toBe(0);
    source.remove();
    destination.remove();
    outside.remove();
  });
});

describe('revealBand / keyboardTarget', () => {
  it('distanceIntoBand 把盒子带回安全带', async () => {
    expect(distanceIntoBand(120, 180, 0, 100)).toBe(80);
    expect(distanceIntoBand(-20, 40, 0, 100)).toBe(-20);
    expect(distanceIntoBand(10, 90, 0, 100)).toBe(0);
    expect(distanceIntoBand(10, 90, 100, 0)).toBe(0); // 空安全带

    const {coveredBy, followsKeyboard} = await import('./keyboardTarget');
    activeStub = stubVisualViewport({height: 500, innerHeight: 800, width: 400, innerWidth: 400});
    expect(followsKeyboard(window)).toBe(false); // jsdom 主指针不是 coarse
    expect(coveredBy(700, 300, 0, window)).toBe(200);
    expect(coveredBy(400, 300, 0, window)).toBe(0);
    expect(coveredBy(700, 0, 0, window)).toBe(0);
    expect(KEYBOARD_EPSILON).toBe(1);
  });
});
