// Copyright (c) Meta Platforms, Inc. and affiliates.
// composables 基础组测试：useMergedRefs / mergeRefs / useCommittedRef /
// useIsomorphicLayoutEffect / useIsHydrating

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, ref, shallowRef} from 'vue';
import {mount} from '@vue/test-utils';
import {renderToString} from '@vue/server-renderer';
import {mergeRefs, useMergedRefs} from './useMergedRefs';
import {useCommittedRef, useCommittedRefInto, asCommittedRef} from './useCommittedRef';
import {useIsomorphicLayoutEffect} from './useIsomorphicLayoutEffect';
import {useIsHydrating} from './useIsHydrating';

describe('mergeRefs / useMergedRefs', () => {
  it('按顺序写入 Vue ref、函数式 ref 与 React 风格 {current} 对象', () => {
    const vueRef = ref<HTMLElement | null>(null);
    const calls: (HTMLElement | null)[] = [];
    const currentRef: {current: HTMLElement | null} = {current: null};
    const merged = mergeRefs(
      vueRef,
      value => calls.push(value),
      currentRef,
    );

    const element = document.createElement('div');
    merged(element);
    expect(vueRef.value).toBe(element);
    expect(calls).toEqual([element]);
    expect(currentRef.current).toBe(element);

    merged(null);
    expect(vueRef.value).toBeNull();
    expect(calls).toEqual([element, null]);
    expect(currentRef.current).toBeNull();
  });

  it('忽略 null/undefined ref 项', () => {
    const element = document.createElement('div');
    expect(() => mergeRefs<HTMLElement>(null, null, undefined)(element)).not.toThrow();
  });

  it('组件里合并模板 ref 与外部 ref，卸载时清空', () => {
    const own = shallowRef<HTMLElement | null>(null);
    const external = shallowRef<HTMLElement | null>(null);
    const Comp = defineComponent({
      setup() {
        const merged = useMergedRefs(own, external);
        return () => h('div', {ref: merged, id: 'merged-target'});
      },
    });
    const wrapper = mount(Comp);
    const element = wrapper.find('#merged-target').element;
    expect(own.value).toBe(element);
    expect(external.value).toBe(element);
    wrapper.unmount();
    expect(own.value).toBeNull();
    expect(external.value).toBeNull();
  });
});

describe('useCommittedRef', () => {
  it('初始值=当前渲染值，prop 变化后刷新为已提交值', async () => {
    const seen: string[] = [];
    const Comp = defineComponent({
      props: {label: {type: String, required: true}},
      setup(props) {
        const committed = useCommittedRef(() => props.label);
        const current = asCommittedRef(committed);
        return () => {
          seen.push(current.current);
          return h('span', committed.value);
        };
      },
    });
    const wrapper = mount(Comp, {props: {label: 'a'}});
    expect(wrapper.text()).toBe('a');
    await wrapper.setProps({label: 'b'});
    await nextTick();
    expect(wrapper.text()).toBe('b');
    expect(seen[seen.length - 1]).toBe('b');
  });

  it('useCommittedRefInto 写入调用方自己的 ref', async () => {
    const target = shallowRef(0);
    const Comp = defineComponent({
      props: {count: {type: Number, required: true}},
      setup(props) {
        useCommittedRefInto(target, () => props.count);
        return () => h('i');
      },
    });
    const wrapper = mount(Comp, {props: {count: 1}});
    expect(target.value).toBe(1);
    await wrapper.setProps({count: 2});
    await nextTick();
    expect(target.value).toBe(2);
  });
});

describe('useIsomorphicLayoutEffect', () => {
  it('挂载后 DOM 已提交时执行，卸载时执行清理', () => {
    const order: string[] = [];
    const Comp = defineComponent({
      setup() {
        const el = shallowRef<HTMLElement | null>(null);
        useIsomorphicLayoutEffect(() => {
          order.push(el.value == null ? 'effect-no-dom' : 'effect-with-dom');
          return () => order.push('cleanup');
        });
        return () => h('div', {ref: el});
      },
    });
    const wrapper = mount(Comp);
    expect(order).toEqual(['effect-with-dom']);
    wrapper.unmount();
    expect(order).toEqual(['effect-with-dom', 'cleanup']);
  });

  it('SSR 渲染时是 no-op', async () => {
    const effect = vi.fn();
    const Comp = defineComponent({
      setup() {
        useIsomorphicLayoutEffect(effect);
        return () => h('div');
      },
    });
    await renderToString(createSSRApp(Comp));
    expect(effect).not.toHaveBeenCalled();
  });
});

describe('useIsHydrating', () => {
  it('SSR 渲染返回 true（渲染服务端形态）', async () => {
    const Comp = defineComponent({
      setup() {
        const isHydrating = useIsHydrating();
        return () => h('div', isHydrating.value ? 'server' : 'client');
      },
    });
    const html = await renderToString(createSSRApp(Comp));
    expect(html).toContain('server');
  });

  it('客户端首帧 true，挂载后变 false', async () => {
    const initial: boolean[] = [];
    const Comp = defineComponent({
      setup() {
        const isHydrating = useIsHydrating();
        initial.push(isHydrating.value);
        return () => h('div', isHydrating.value ? 'hydrating' : 'ready');
      },
    });
    const wrapper = mount(Comp);
    expect(initial).toEqual([true]);
    await nextTick();
    expect(wrapper.text()).toBe('ready');
    wrapper.unmount();
  });
});
