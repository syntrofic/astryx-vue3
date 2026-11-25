// Copyright (c) Meta Platforms, Inc. and affiliates.
// composables 测试：useControllableState / useMediaQuery / mediaQuery helpers

import {afterEach, describe, expect, it} from 'vitest';
import {defineComponent, h, nextTick, shallowRef} from 'vue';
import {mount} from '@vue/test-utils';
import {useControllableState} from './useControllableState';
import {useMediaQuery} from './useMediaQuery';
import {isCoarsePointer, matchesMediaQuery, TOUCH_QUERY} from './mediaQuery';

describe('useControllableState', () => {
  it('非受控：内部状态更新并通知 onChange', async () => {
    const changes: string[] = [];
    const holder: {
      update: ((next: string | ((prev: string) => string)) => string) | null;
    } = {update: null};
    const states: string[] = [];
    const Comp = defineComponent({
      setup() {
        const [state, setState] = useControllableState<string>({
          defaultValue: 'initial',
          onChange: next => changes.push(next),
        });
        holder.update = setState;
        return () => {
          states.push(state.value);
          return h('span', state.value);
        };
      },
    });
    const wrapper = mount(Comp);
    expect(wrapper.text()).toBe('initial');
    holder.update?.('next');
    await nextTick();
    expect(wrapper.text()).toBe('next');
    expect(changes).toEqual(['next']);
    // 函数式更新
    holder.update?.(previous => `${previous}!`);
    await nextTick();
    expect(wrapper.text()).toBe('next!');
    expect(states[states.length - 1]).toBe('next!');
    wrapper.unmount();
  });

  it('受控：渲染 value，setter 只通知不改内部状态', async () => {
    const changes: string[] = [];
    const value = shallowRef<string | undefined>('controlled');
    const holder: {update: ((next: string) => string) | null} = {update: null};
    const Comp = defineComponent({
      setup() {
        const [state, setState] = useControllableState<string>({
          value: () => value.value,
          defaultValue: 'fallback',
          onChange: next => changes.push(next),
        });
        holder.update = setState;
        return () => h('span', state.value);
      },
    });
    const wrapper = mount(Comp);
    expect(wrapper.text()).toBe('controlled');
    holder.update?.('attempt');
    await nextTick();
    // 受控：内部不写，渲染仍是 prop 值
    expect(wrapper.text()).toBe('controlled');
    expect(changes).toEqual(['attempt']);
    // 父组件更新受控值
    value.value = 'from-parent';
    await nextTick();
    expect(wrapper.text()).toBe('from-parent');
    // 切回非受控：用 defaultValue 的内部状态
    value.value = undefined;
    await nextTick();
    expect(wrapper.text()).toBe('fallback');
    wrapper.unmount();
  });

  it('null 视为合法受控值（只有 undefined 表示非受控）', () => {
    const value = shallowRef<string | null | undefined>(null);
    let rendered: string | null | undefined;
    let isControlledUpdate: unknown;
    const Comp = defineComponent({
      setup() {
        const [state] = useControllableState<string | null>({
          value: () => value.value,
          defaultValue: 'fallback',
        });
        isControlledUpdate = () => state.value;
        return () => {
          rendered = state.value;
          return h('i');
        };
      },
    });
    mount(Comp);
    expect(rendered).toBeNull();
    expect(isControlledUpdate).toBeTypeOf('function');
  });
});

interface MediaStub {
  set(query: string, matches: boolean): void;
  listenerCount(query: string): number;
}

function stubMatchMedia(initial: Record<string, boolean> = {}): MediaStub {
  const state: Record<string, boolean> = {...initial};
  const listeners = new Map<string, Set<(event: {matches: boolean}) => void>>();
  const matchMedia = (query: string): MediaQueryList => {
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
    listenerCount(query) {
      return listeners.get(query)?.size ?? 0;
    },
  };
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

describe('useMediaQuery', () => {
  it('挂载后读取真实匹配值，并随媒体查询变化更新', async () => {
    const stub = stubMatchMedia({'(max-width: 600px)': false});
    const Comp = defineComponent({
      setup() {
        const isMobile = useMediaQuery('(max-width: 600px)');
        return () => h('span', isMobile.value ? 'mobile' : 'desktop');
      },
    });
    const wrapper = mount(Comp);
    await nextTick();
    expect(wrapper.text()).toBe('desktop');
    stub.set('(max-width: 600px)', true);
    await nextTick();
    expect(wrapper.text()).toBe('mobile');
    expect(stub.listenerCount('(max-width: 600px)')).toBe(1);
    wrapper.unmount();
    expect(stub.listenerCount('(max-width: 600px)')).toBe(0);
  });

  it('同一 query 的多个调用方共享一个监听器', async () => {
    const stub = stubMatchMedia();
    const query = '(min-width: 1000px)';
    const Comp = defineComponent({
      setup() {
        const a = useMediaQuery(query);
        const b = useMediaQuery(query);
        return () => h('i', `${String(a.value)}${String(b.value)}`);
      },
    });
    const wrapper = mount(Comp);
    await nextTick();
    expect(stub.listenerCount(query)).toBe(1);
    wrapper.unmount();
    expect(stub.listenerCount(query)).toBe(0);
  });

  it('query 变化时重新订阅', async () => {
    const stub = stubMatchMedia({
      '(min-width: 1px)': true,
      '(min-width: 2px)': false,
    });
    const query = shallowRef('(min-width: 1px)');
    const Comp = defineComponent({
      setup() {
        const matches = useMediaQuery(() => query.value);
        return () => h('span', matches.value ? 'yes' : 'no');
      },
    });
    const wrapper = mount(Comp);
    await nextTick();
    expect(wrapper.text()).toBe('yes');
    expect(stub.listenerCount('(min-width: 1px)')).toBe(1);
    query.value = '(min-width: 2px)';
    await nextTick();
    expect(wrapper.text()).toBe('no');
    expect(stub.listenerCount('(min-width: 1px)')).toBe(0);
    expect(stub.listenerCount('(min-width: 2px)')).toBe(1);
    wrapper.unmount();
  });

  it('没有 matchMedia 时返回 serverDefault（SSR/测试 DOM）', async () => {
    delete (window as {matchMedia?: typeof window.matchMedia}).matchMedia;
    const Comp = defineComponent({
      setup() {
        const matches = useMediaQuery('(prefers-reduced-motion: reduce)', true);
        return () => h('span', matches.value ? 'default-true' : 'default-false');
      },
    });
    const wrapper = mount(Comp);
    await nextTick();
    expect(wrapper.text()).toBe('default-true');
    wrapper.unmount();
  });
});

describe('mediaQuery helpers', () => {
  it('matchesMediaQuery / isCoarsePointer 读对应 query', () => {
    stubMatchMedia({[TOUCH_QUERY]: true, '(max-width: 10px)': false});
    expect(matchesMediaQuery(window, TOUCH_QUERY)).toBe(true);
    expect(isCoarsePointer(window)).toBe(true);
    expect(matchesMediaQuery(window, '(max-width: 10px)')).toBe(false);
    expect(matchesMediaQuery(undefined, TOUCH_QUERY)).toBe(false);
  });
});
