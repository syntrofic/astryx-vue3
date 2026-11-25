// Copyright (c) Meta Platforms, Inc. and affiliates.
// useAdaptivePresentation 契约测试：SSR 快照、固定呈现不订阅、adaptive 媒体切换。

import {afterEach, describe, expect, it} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, ref, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import {
  COMPACT_TOUCH_PRESENTATION_QUERY,
  useAdaptivePresentation,
  type AdaptivePresentation,
} from './useAdaptivePresentation';

interface MediaStub {
  set(query: string, matches: boolean): void;
  readCount(): number;
  listenerCount(query: string): number;
}

function stubMatchMedia(initial: Record<string, boolean> = {}): MediaStub {
  const state: Record<string, boolean> = {...initial};
  const listeners = new Map<string, Set<(event: {matches: boolean}) => void>>();
  let reads = 0;
  const matchMedia = (query: string): MediaQueryList => {
    reads += 1;
    let set = listeners.get(query);
    if (set == null) {
      set = new Set();
      listeners.set(query, set);
    }
    const entry = set;
    return {
      get matches() {
        return state[query] ?? false;
      },
      media: query,
      onchange: null,
      addEventListener: (_type: string, callback: unknown) => {
        entry.add(callback as (event: {matches: boolean}) => void);
      },
      removeEventListener: (_type: string, callback: unknown) => {
        entry.delete(callback as (event: {matches: boolean}) => void);
      },
      addListener: (callback: unknown) => {
        entry.add(callback as (event: {matches: boolean}) => void);
      },
      removeListener: (callback: unknown) => {
        entry.delete(callback as (event: {matches: boolean}) => void);
      },
      dispatchEvent: () => false,
    } as unknown as MediaQueryList;
  };
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: matchMedia,
  });
  return {
    set(query, matches) {
      state[query] = matches;
      for (const listener of listeners.get(query) ?? []) {
        listener({matches});
      }
    },
    readCount: () => reads,
    listenerCount(query) {
      return listeners.get(query)?.size ?? 0;
    },
  };
}

const Probe = defineComponent({
  name: 'Probe',
  props: {presentation: {type: String, required: true}},
  setup(componentProps) {
    const resolved = useAdaptivePresentation(
      () => componentProps.presentation as AdaptivePresentation,
    );
    return () => h('span', resolved.value);
  },
});

async function renderSSR(presentation: AdaptivePresentation): Promise<string> {
  const app = createSSRApp({
    render: () => h(Probe as Component, {presentation}),
  });
  return renderToString(app);
}

const hadMatchMedia = Object.prototype.hasOwnProperty.call(window, 'matchMedia');
const originalMatchMedia = window.matchMedia;

afterEach(() => {
  if (hadMatchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: originalMatchMedia,
    });
  } else {
    delete (window as {matchMedia?: typeof window.matchMedia}).matchMedia;
  }
});

describe('useAdaptivePresentation (SSR)', () => {
  it('服务端快照非紧凑：adaptive 解析为 popover，固定呈现保持自身', async () => {
    expect(await renderSSR('adaptive')).toContain('>popover<');
    expect(await renderSSR('popover')).toContain('>popover<');
    expect(await renderSSR('bottom-sheet')).toContain('>bottom-sheet<');
  });

  it('服务端不读取 matchMedia', async () => {
    const stub = stubMatchMedia();
    await renderSSR('adaptive');
    expect(stub.readCount()).toBe(0);
  });
});

describe('useAdaptivePresentation (client)', () => {
  it('紧凑 + 粗指针 → bottom-sheet；离开紧凑 → popover', async () => {
    const stub = stubMatchMedia();
    const wrapper = mount(Probe, {props: {presentation: 'adaptive'}});
    await nextTick();
    expect(wrapper.text()).toBe('popover');
    expect(stub.listenerCount(COMPACT_TOUCH_PRESENTATION_QUERY)).toBe(1);

    stub.set(COMPACT_TOUCH_PRESENTATION_QUERY, true);
    await nextTick();
    expect(wrapper.text()).toBe('bottom-sheet');

    stub.set(COMPACT_TOUCH_PRESENTATION_QUERY, false);
    await nextTick();
    expect(wrapper.text()).toBe('popover');
    wrapper.unmount();
    expect(stub.listenerCount(COMPACT_TOUCH_PRESENTATION_QUERY)).toBe(0);
  });

  it('挂载时已紧凑 + 粗指针则首帧后解析为 bottom-sheet', async () => {
    stubMatchMedia({[COMPACT_TOUCH_PRESENTATION_QUERY]: true});
    const wrapper = mount(Probe, {props: {presentation: 'adaptive'}});
    await nextTick();
    expect(wrapper.text()).toBe('bottom-sheet');
    wrapper.unmount();
  });

  it('固定呈现从不读取/订阅媒体查询', async () => {
    const stub = stubMatchMedia({[COMPACT_TOUCH_PRESENTATION_QUERY]: true});
    const wrapper = mount(Probe, {props: {presentation: 'popover'}});
    await nextTick();
    expect(wrapper.text()).toBe('popover');
    expect(stub.readCount()).toBe(0);
    expect(stub.listenerCount(COMPACT_TOUCH_PRESENTATION_QUERY)).toBe(0);
    wrapper.unmount();
  });

  it('presentation prop 在 popover 与 adaptive 间切换时重订/退订', async () => {
    const stub = stubMatchMedia({[COMPACT_TOUCH_PRESENTATION_QUERY]: true});
    const current = ref<AdaptivePresentation>('popover');
    const Host = defineComponent({
      setup() {
        const resolved = useAdaptivePresentation(() => current.value);
        return () => h('span', resolved.value);
      },
    });
    const wrapper = mount(Host);
    await nextTick();
    expect(wrapper.text()).toBe('popover');
    expect(stub.listenerCount(COMPACT_TOUCH_PRESENTATION_QUERY)).toBe(0);

    current.value = 'adaptive';
    await nextTick();
    await nextTick();
    expect(wrapper.text()).toBe('bottom-sheet');
    expect(stub.listenerCount(COMPACT_TOUCH_PRESENTATION_QUERY)).toBe(1);

    current.value = 'bottom-sheet';
    await nextTick();
    await nextTick();
    expect(wrapper.text()).toBe('bottom-sheet');
    expect(stub.listenerCount(COMPACT_TOUCH_PRESENTATION_QUERY)).toBe(0);
    wrapper.unmount();
  });
});
