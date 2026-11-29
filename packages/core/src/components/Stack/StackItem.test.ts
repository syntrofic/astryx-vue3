// Copyright (c) Meta Platforms, Inc. and affiliates.

import {afterEach, describe, expect, it, vi} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h, nextTick} from 'vue';
import {renderToString} from '@vue/server-renderer';
import StackItem from './StackItem.vue';

describe('StackItem', () => {
  it('SSR 冒烟：div.astryx-stack-item，默认无 data-size', async () => {
    const app = createSSRApp({
      render: () => h(StackItem, {}, {default: () => 'Item'}),
    });
    const html = await renderToString(app);
    expect(html).toContain('class="astryx-stack-item');
    expect(html).toContain('Item');
    expect(html).not.toContain('data-size');
    expect(html).not.toContain('style=');
  });

  it('size 反射为 data-size（fill / static）', () => {
    expect(mount(StackItem, {props: {size: 'fill'}}).attributes('data-size')).toBe('fill');
    expect(mount(StackItem, {props: {size: 'static'}}).attributes('data-size')).toBe(
      'static',
    );
  });

  it('flex min-size 重置总是应用；size 默认 static', () => {
    const wrapper = mount(StackItem);
    expect(wrapper.classes()).toContain('astryx-stack-item__reset');
    expect(wrapper.classes()).toContain('astryx-stack-item__size-static');
    expect(wrapper.classes()).not.toContain('astryx-stack-item__size-fill');

    const fill = mount(StackItem, {props: {size: 'fill'}});
    expect(fill.classes()).toContain('astryx-stack-item__size-fill');
    expect(fill.classes()).not.toContain('astryx-stack-item__size-static');
  });

  it('crossAlignSelf 四值映射到内部类', () => {
    for (const value of ['start', 'center', 'end', 'stretch'] as const) {
      const wrapper = mount(StackItem, {props: {crossAlignSelf: value}});
      expect(wrapper.classes()).toContain(
        `astryx-stack-item__cross-align-self-${value}`,
      );
    }
  });

  it('isScrollable → overflow:auto 内部类', () => {
    expect(mount(StackItem, {props: {isScrollable: true}}).classes()).toContain(
      'astryx-stack-item__scrollable',
    );
    expect(mount(StackItem).classes()).not.toContain('astryx-stack-item__scrollable');
  });

  it('as 多态渲染', () => {
    expect(mount(StackItem, {props: {as: 'span'}}).element.tagName).toBe('SPAN');
    expect(mount(StackItem, {props: {as: 'li'}}).element.tagName).toBe('LI');
  });

  it('attrs 透传（class 合并 / id / role / aria-* / data-*）', () => {
    const wrapper = mount(StackItem, {
      attrs: {
        id: 'item',
        role: 'group',
        'aria-label': 'label',
        'data-testid': 'item-root',
        class: 'consumer',
      },
      slots: {default: 'Item'},
    });
    expect(wrapper.attributes('id')).toBe('item');
    expect(wrapper.attributes('role')).toBe('group');
    expect(wrapper.attributes('aria-label')).toBe('label');
    expect(wrapper.attributes('data-testid')).toBe('item-root');
    expect(wrapper.classes()).toContain('astryx-stack-item');
    expect(wrapper.classes()).toContain('consumer');
  });

  it('内联样式：xstyle 先、调用方 style 后（后者覆盖）', () => {
    const wrapper = mount(StackItem, {
      props: {xstyle: {marginTop: '1px', marginLeft: '4px'}},
      attrs: {style: {marginTop: '2px'}},
    });
    const style = (wrapper.element as HTMLElement).style;
    expect(style.marginTop).toBe('2px');
    expect(style.marginLeft).toBe('4px');
  });

  it('ref 暴露根元素', () => {
    const wrapper = mount(StackItem);
    expect((wrapper.vm as unknown as {el: Element}).el).toBe(wrapper.element);
  });
});

// ===========================================================================
// 滚动区域无障碍命名（官方 hooks/StackItemScrollRegion.tsx +
// hooks/useScrollRegionProps.ts）：isScrollable 且 div/span 且内容溢出时，
// 元素是 caller 命名（或译文 "Content"）的 group。
//
// jsdom 没有布局：stub computed style + 实例级几何属性（与 ScrollableArea.test.ts
// 同一套路）；window resize 是 observeMainOverflow 监听的重测信号之一。
// ===========================================================================
describe('StackItem — 滚动区域命名（客户端测量）', () => {
  function mockComputedStyle(): void {
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      display: 'block',
      writingMode: 'horizontal-tb',
      direction: 'ltr',
      overflowX: 'visible',
      overflowY: 'auto',
    } as CSSStyleDeclaration);
  }

  function mockGeometry(
    el: HTMLElement,
    {clientHeight = 100, scrollHeight = 400}: {clientHeight?: number; scrollHeight?: number} = {},
  ): void {
    Object.defineProperties(el, {
      isConnected: {value: true, configurable: true},
      clientWidth: {value: 200, configurable: true},
      clientHeight: {value: clientHeight, configurable: true},
      scrollWidth: {value: 200, configurable: true},
      scrollHeight: {value: scrollHeight, configurable: true},
    });
  }

  async function remeasure(): Promise<void> {
    window.dispatchEvent(new Event('resize'));
    await new Promise(resolve => setTimeout(resolve, 20));
    await nextTick();
    await nextTick();
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('isScrollable + 溢出 → role="group" + aria-label="Content"（默认译文）', async () => {
    mockComputedStyle();
    const wrapper = mount(StackItem, {
      props: {isScrollable: true},
      slots: {default: 'Item'},
    });
    const el = wrapper.element as HTMLElement;
    // 首帧（未测量）不输出 role/aria-label，与官方初始渲染一致。
    expect(el.getAttribute('role')).toBeNull();
    mockGeometry(el);
    await remeasure();
    expect(el.getAttribute('role')).toBe('group');
    expect(el.getAttribute('aria-label')).toBe('Content');
    wrapper.unmount();
  });

  it('isScrollable 但内容不溢出 → 不补 role/aria-label', async () => {
    mockComputedStyle();
    const wrapper = mount(StackItem, {
      props: {isScrollable: true},
      slots: {default: 'Item'},
    });
    const el = wrapper.element as HTMLElement;
    mockGeometry(el, {scrollHeight: 100});
    await remeasure();
    expect(el.getAttribute('role')).toBeNull();
    expect(el.getAttribute('aria-label')).toBeNull();
    wrapper.unmount();
  });

  it('caller role attr 胜出：区域不观察、不配默认名', async () => {
    mockComputedStyle();
    const wrapper = mount(StackItem, {
      props: {isScrollable: true},
      attrs: {role: 'main'},
      slots: {default: 'Item'},
    });
    const el = wrapper.element as HTMLElement;
    mockGeometry(el);
    await remeasure();
    expect(el.getAttribute('role')).toBe('main');
    expect(el.getAttribute('aria-label')).toBeNull();
    wrapper.unmount();
  });

  it('caller aria-label attr 胜出：溢出时以 caller 名称命名 group', async () => {
    mockComputedStyle();
    const wrapper = mount(StackItem, {
      props: {isScrollable: true},
      attrs: {'aria-label': 'Feed'},
      slots: {default: 'Item'},
    });
    const el = wrapper.element as HTMLElement;
    mockGeometry(el);
    await remeasure();
    expect(el.getAttribute('role')).toBe('group');
    expect(el.getAttribute('aria-label')).toBe('Feed');
    wrapper.unmount();
  });

  it('as="li"（非 div/span）即使溢出也不参与测量命名', async () => {
    mockComputedStyle();
    const wrapper = mount(StackItem, {
      props: {isScrollable: true, as: 'li'},
      slots: {default: 'Item'},
    });
    const el = wrapper.element as HTMLElement;
    mockGeometry(el);
    await remeasure();
    expect(el.getAttribute('role')).toBeNull();
    expect(el.getAttribute('aria-label')).toBeNull();
    wrapper.unmount();
  });

  it('isScrollable=false 不观察', async () => {
    mockComputedStyle();
    const wrapper = mount(StackItem, {slots: {default: 'Item'}});
    const el = wrapper.element as HTMLElement;
    mockGeometry(el);
    await remeasure();
    expect(el.getAttribute('role')).toBeNull();
    expect(el.getAttribute('aria-label')).toBeNull();
    wrapper.unmount();
  });

  it('SSR：isScrollable 也不输出 role/aria-label（overflows 初始 false）', async () => {
    const app = createSSRApp({
      render: () => h(StackItem, {isScrollable: true}, {default: () => 'Item'}),
    });
    const html = await renderToString(app);
    expect(html).not.toContain('role=');
    expect(html).not.toContain('aria-label');
  });
});
