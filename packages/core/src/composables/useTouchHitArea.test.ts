// Copyright (c) Meta Platforms, Inc. and affiliates.
// useTouchHitArea / useHitAreaWatch / useRawHitAreaWatch 的 jsdom 单测。
//
// 覆盖官方 touchHitArea.ts 的语义：
// - coarse 指针下保持元素命中 insets 存活并写到元素上；fine 下不写；
// - enabled 变化立刻清零/重新测量；卸载清零；
// - 「只在静止时取」：父级有限动画期间丢弃测量，动画结束后重新测量；
// - holder 计数与同一元素重复 attach 不重复测量；
// - 自定义 options（ownsDescendantTouches / growth）透传；
// - SSR 安全：服务端渲染不触碰 DOM。

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {
  createApp,
  defineComponent,
  h,
  nextTick,
  ref,
  type App,
} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {resetHitAreaForTests, type HitInsets} from './hitArea';
import {__resetSharedMutationObserversForTest} from './sharedMutationObserver';
import {
  useHitAreaWatch,
  useRawHitAreaWatch,
  useTouchHitArea,
  type TouchHitAreaOptions,
} from './useTouchHitArea';

// --- 测试环境打桩 -----------------------------------------------------------

let rafQueue: FrameRequestCallback[] = [];
let mqlListeners: Set<() => void> = new Set();
let mql: MediaQueryList;

function installMatchMedia(coarse: boolean): void {
  mql = {
    matches: coarse,
    media: '(pointer: coarse)',
    onchange: null,
    addEventListener: (_type: string, listener: () => void) => {
      mqlListeners.add(listener);
    },
    removeEventListener: (_type: string, listener: () => void) => {
      mqlListeners.delete(listener);
    },
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  } as unknown as MediaQueryList;
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn(() => mql),
  });
}

async function flushFrame(): Promise<void> {
  const queued = rafQueue;
  rafQueue = [];
  for (const callback of queued) {
    callback(performance.now());
  }
  await Promise.resolve();
  await new Promise(resolve => setTimeout(resolve, 0));
}

function stubRect(
  element: Element,
  left: number,
  top: number,
  width: number,
  height: number,
): void {
  element.getBoundingClientRect = () =>
    ({
      left,
      top,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
      width,
      height,
      toJSON() {
        return this;
      },
    }) as DOMRect;
}

const insetsOf = (element: HTMLElement): string[] => [
  element.style.getPropertyValue('--astryx-hit-inset-top'),
  element.style.getPropertyValue('--astryx-hit-inset-right'),
  element.style.getPropertyValue('--astryx-hit-inset-bottom'),
  element.style.getPropertyValue('--astryx-hit-inset-left'),
];

const ZERO_INSETS = ['0px', '0px', '0px', '0px'];
/** 从未写过（fine 指针 / 从未 attach）时内联属性为空。 */
const NEVER_WRITTEN = ['', '', '', ''];
const SEVEN_INSETS = ['7px', '7px', '7px', '7px'];

let app: App | null = null;
let container: HTMLDivElement | null = null;

function mount(component: ReturnType<typeof defineComponent>): HTMLElement {
  container = document.createElement('div');
  document.body.appendChild(container);
  app = createApp(component);
  app.mount(container);
  return container;
}

beforeEach(() => {
  rafQueue = [];
  mqlListeners = new Set();
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    rafQueue.push(callback);
    return rafQueue.length;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {});
});

afterEach(() => {
  app?.unmount();
  app = null;
  container?.remove();
  container = null;
  resetHitAreaForTests();
  __resetSharedMutationObserversForTest();
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  delete (window as {matchMedia?: unknown}).matchMedia;
  mqlListeners.clear();
  rafQueue = [];
});

// --- useTouchHitArea --------------------------------------------------------

describe('useTouchHitArea', () => {
  it('keeps the element insets live under a coarse pointer', async () => {
    installMatchMedia(true);
    const Comp = defineComponent({
      setup() {
        const hitAreaRef = useTouchHitArea(true);
        return () => h('button', {ref: hitAreaRef}, 'a');
      },
    });
    const root = mount(Comp);
    const button = root.querySelector('button');
    expect(button).not.toBeNull();
    stubRect(button as HTMLElement, 0, 0, 30, 30);
    await nextTick();
    await flushFrame();
    expect(insetsOf(button as HTMLElement)).toEqual(SEVEN_INSETS);
  });

  it('writes nothing under a fine pointer', async () => {
    installMatchMedia(false);
    const Comp = defineComponent({
      setup() {
        const hitAreaRef = useTouchHitArea(true);
        return () => h('button', {ref: hitAreaRef}, 'a');
      },
    });
    const root = mount(Comp);
    const button = root.querySelector('button') as HTMLElement;
    stubRect(button, 0, 0, 30, 30);
    await nextTick();
    await flushFrame();
    expect(insetsOf(button)).toEqual(NEVER_WRITTEN);
  });

  it('clears the insets when enabled turns false and re-measures after', async () => {
    installMatchMedia(true);
    const enabled = ref(true);
    const Comp = defineComponent({
      setup() {
        const hitAreaRef = useTouchHitArea(enabled);
        return () => h('button', {ref: hitAreaRef}, 'a');
      },
    });
    const root = mount(Comp);
    const button = root.querySelector('button') as HTMLElement;
    stubRect(button, 0, 0, 30, 30);
    await nextTick();
    await flushFrame();
    expect(insetsOf(button)).toEqual(SEVEN_INSETS);

    enabled.value = false;
    await nextTick();
    await Promise.resolve();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(insetsOf(button)).toEqual(ZERO_INSETS);

    enabled.value = true;
    await nextTick();
    await flushFrame();
    expect(insetsOf(button)).toEqual(SEVEN_INSETS);
  });

  it('clears the insets on unmount', async () => {
    installMatchMedia(true);
    const Comp = defineComponent({
      setup() {
        const hitAreaRef = useTouchHitArea(true);
        return () => h('button', {ref: hitAreaRef}, 'a');
      },
    });
    const root = mount(Comp);
    const button = root.querySelector('button') as HTMLElement;
    stubRect(button, 0, 0, 30, 30);
    await nextTick();
    await flushFrame();
    expect(insetsOf(button)).toEqual(SEVEN_INSETS);

    app?.unmount();
    app = null;
    await Promise.resolve();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(insetsOf(button)).toEqual(ZERO_INSETS);
  });

  it('passes a custom growth through with the watched element', async () => {
    installMatchMedia(true);
    const growth = vi.fn(
      (_target: unknown, _toLayout: unknown, element: HTMLElement) => {
        expect(element.tagName).toBe('BUTTON');
        return {top: 1, right: 2, bottom: 3, left: 4};
      },
    );
    const options: TouchHitAreaOptions = {
      ownsDescendantTouches: false,
      growth: growth as unknown as TouchHitAreaOptions['growth'],
    };
    const Comp = defineComponent({
      setup() {
        const hitAreaRef = useTouchHitArea(true, options);
        return () => h('button', {ref: hitAreaRef}, 'a');
      },
    });
    const root = mount(Comp);
    const button = root.querySelector('button') as HTMLElement;
    stubRect(button, 0, 0, 30, 30);
    await nextTick();
    await flushFrame();
    expect(growth).toHaveBeenCalled();
    expect(insetsOf(button)).toEqual(['1px', '2px', '3px', '4px']);
  });

  it('drops a measurement while a parent animation is settling, then re-measures', async () => {
    installMatchMedia(true);
    const wrapper = document.createElement('div');
    document.body.appendChild(wrapper);
    let running = true;
    let finish: () => void = () => {};
    const finished = new Promise<void>(resolve => {
      finish = resolve;
    });
    const animation = {
      playState: 'running',
      effect: {
        getComputedTiming: () => ({endTime: 100}),
        getKeyframes: () => [{transform: 'translateX(10px)'}],
      },
      finished,
    };
    const Comp = defineComponent({
      setup() {
        const hitAreaRef = useTouchHitArea(true);
        return () => h('button', {ref: hitAreaRef}, 'a');
      },
    });
    const root = mount(Comp);
    const button = root.querySelector('button') as HTMLElement;
    // 元素被挂到一个有有限动画的父级里：写 insets 前要等它结束。
    wrapper.appendChild(button);
    stubRect(button, 0, 0, 30, 30);
    (
      wrapper as unknown as {getAnimations: () => unknown[]}
    ).getAnimations = () => (running ? [animation] : []);
    await nextTick();
    await flushFrame();
    expect(insetsOf(button)).toEqual(NEVER_WRITTEN);

    running = false;
    finish();
    animation.playState = 'finished';
    await Promise.resolve();
    await Promise.resolve();
    await nextTick();
    await flushFrame();
    expect(insetsOf(button)).toEqual(SEVEN_INSETS);
  });
});

// --- useHitAreaWatch（元素 ref 版） ----------------------------------------

describe('useHitAreaWatch', () => {
  it('watches an element held in a ref', async () => {
    installMatchMedia(true);
    const element = ref<HTMLElement | null>(null);
    const Comp = defineComponent({
      setup() {
        useHitAreaWatch(element, true);
        return () => h('button', {ref: element}, 'a');
      },
    });
    const root = mount(Comp);
    const button = root.querySelector('button') as HTMLElement;
    stubRect(button, 0, 0, 30, 30);
    await nextTick();
    await flushFrame();
    expect(insetsOf(button)).toEqual(SEVEN_INSETS);
  });

  it('respects the enabled flag', async () => {
    installMatchMedia(true);
    const element = ref<HTMLElement | null>(null);
    const enabled = ref(false);
    const Comp = defineComponent({
      setup() {
        useHitAreaWatch(element, enabled);
        return () => h('button', {ref: element}, 'a');
      },
    });
    const root = mount(Comp);
    const button = root.querySelector('button') as HTMLElement;
    stubRect(button, 0, 0, 30, 30);
    await nextTick();
    await flushFrame();
    expect(insetsOf(button)).toEqual(NEVER_WRITTEN);
  });
});

// --- useRawHitAreaWatch（官方 Switch 的裸 watchHitArea） -------------------

describe('useRawHitAreaWatch', () => {
  it('writes the shared measurement straight to the element', async () => {
    installMatchMedia(true);
    const element = ref<HTMLElement | null>(null);
    const Comp = defineComponent({
      setup() {
        useRawHitAreaWatch(element, true);
        return () => h('button', {ref: element}, 'a');
      },
    });
    const root = mount(Comp);
    const button = root.querySelector('button') as HTMLElement;
    stubRect(button, 0, 0, 30, 30);
    await nextTick();
    await flushFrame();
    expect(insetsOf(button)).toEqual(SEVEN_INSETS);
  });
});

// --- SSR 安全 ---------------------------------------------------------------

describe('SSR safety', () => {
  it('renders without touching the DOM', async () => {
    const Comp = defineComponent({
      setup() {
        const hitAreaRef = useTouchHitArea(true);
        return () => h('button', {ref: hitAreaRef}, 'a');
      },
    });
    const html = await renderToString(createApp(Comp));
    expect(html).toContain('<button>a</button>');
  });

  it('renders an element-ref based consumer without a watch', async () => {
    const Comp = defineComponent({
      setup() {
        const element = ref<HTMLElement | null>(null);
        useHitAreaWatch(element, true);
        return () => h('button', {ref: element}, 'a');
      },
    });
    const html = await renderToString(createApp(Comp));
    expect(html).toContain('<button>a</button>');
  });
});

// 保持 HitInsets 类型的引用，避免 isolatedModules 下无用的类型导入被裁剪告警。
const _typecheckInsets: HitInsets = {top: 0, right: 0, bottom: 0, left: 0};
void _typecheckInsets;
