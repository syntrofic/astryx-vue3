// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file keyboardTestHarness.ts
 * @output 软键盘测试工具：在 jsdom 里安装 stub 的 visualViewport，模拟键盘开合
 * @position 仅测试用（被 composables 与组件的 *.test.ts 引用），不进入
 *   composables 的公共 barrel。
 *
 * jsdom 没有 visualViewport（也没有 matchMedia），软键盘模块因此读不到键盘。
 * 这个 harness 安装一个可手动改高度、派发 resize/scroll 的视口替身：
 * `height` 变小即键盘弹起（`layoutViewportHeight - height`）。
 */

interface FakeVisualViewport {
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

export interface VisualViewportStub {
  readonly viewport: FakeVisualViewport;
  /** 改 visualViewport 高度（模拟键盘滑出/滑入）；需再调用 fire 派发上报。 */
  setHeight(height: number): void;
  /** 派发 visualViewport 的 resize（默认）或 scroll。 */
  fire(type?: 'resize' | 'scroll'): void;
  /** 该类型事件当前的监听器数量（验证「一个 window 一组监听器」）。 */
  listenerCount(type: string): number;
  /** 卸载 stub：删除 visualViewport，恢复 innerHeight / innerWidth / virtualKeyboard。 */
  restore(): void;
}

interface InstallOptions {
  /** 键盘弹起后的可视高度；默认等于 innerHeight（无键盘）。 */
  height?: number;
  innerHeight?: number;
  width?: number;
  innerWidth?: number;
  scale?: number;
  /** 是否假装有 VirtualKeyboard API（Chrome on Android profile）。 */
  virtualKeyboard?: boolean;
}

let savedInnerHeight: number | null = null;
let savedInnerWidth: number | null = null;
let savedVirtualKeyboard = false;

/**
 * 安装 visualViewport stub。调用方必须在测试结束（afterEach）调用 restore。
 *
 * @example
 * ```ts
 * const stub = installVisualViewportStub({innerHeight: 800, height: 800});
 * stub.setHeight(500); // 键盘弹起 300px
 * stub.fire();
 * ```
 */
export function installVisualViewportStub({
  height = 800,
  innerHeight = 800,
  width = 400,
  innerWidth = 400,
  scale = 1,
  virtualKeyboard = false,
}: InstallOptions = {}): VisualViewportStub {
  if (savedInnerHeight == null) {
    savedInnerHeight = window.innerHeight;
    savedInnerWidth = window.innerWidth;
  }
  const listeners = new Map<string, Set<(event: Event) => void>>();
  const viewport: FakeVisualViewport = {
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
  savedVirtualKeyboard = 'virtualKeyboard' in window.navigator;
  if (virtualKeyboard && !savedVirtualKeyboard) {
    Object.defineProperty(window.navigator, 'virtualKeyboard', {
      configurable: true,
      value: {},
    });
  }
  return {
    viewport,
    setHeight(next) {
      viewport.height = next;
    },
    fire(type = 'resize') {
      for (const listener of [...(listeners.get(type) ?? [])]) {
        const event = new Event(type);
        // jsdom 手动创建的 Event 的 timeStamp 是 epoch 毫秒；真实浏览器的
        // timeStamp 与 performance.now() 同一时间轴。键盘模块/guide 用它做
        // transition 的 start（motion 时钟），这里对齐到 performance 时间轴。
        Object.defineProperty(event, 'timeStamp', {
          configurable: true,
          value: performance.now(),
        });
        listener(event);
      }
    },
    listenerCount(type) {
      return listeners.get(type)?.size ?? 0;
    },
    restore() {
      delete (window as unknown as {visualViewport?: unknown}).visualViewport;
      if (savedInnerHeight != null) {
        Object.defineProperty(window, 'innerHeight', {
          configurable: true,
          value: savedInnerHeight,
        });
        Object.defineProperty(window, 'innerWidth', {
          configurable: true,
          value: savedInnerWidth,
        });
      }
      if (!savedVirtualKeyboard) {
        delete (window.navigator as unknown as {virtualKeyboard?: unknown}).virtualKeyboard;
      }
    },
  };
}

/**
 * 让 stub 的层元素按内联 `--_layer-keyboard-max-block-size` cap 返回盒子：
 * jsdom 不做布局，cap 生效后元素高度不会真的变化，测试用这个 hook 模拟
 * 「层被 cap 后 bottom 收到键盘上沿之上」。
 *
 * @param element 层元素
 * @param box 未 cap 时的盒子（top/bottom）
 */
export function stubLayerBox(
  element: HTMLElement,
  box: {top: number; bottom: number},
): () => void {
  const original = element.getBoundingClientRect.bind(element);
  const rect = (): DOMRect => {
    const capText = element.style.getPropertyValue('--_layer-keyboard-max-block-size');
    const cap = capText.endsWith('px') ? Number.parseFloat(capText) : null;
    const bottom = cap == null ? box.bottom : box.top + cap;
    return {
      x: 0,
      y: box.top,
      top: box.top,
      bottom,
      left: 0,
      right: 320,
      width: 320,
      height: bottom - box.top,
      toJSON: () => ({}),
    } as DOMRect;
  };
  element.getBoundingClientRect = rect;
  return () => {
    element.getBoundingClientRect = original;
  };
}
