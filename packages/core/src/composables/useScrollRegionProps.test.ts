// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file useScrollRegionProps.test.ts
 * @output useScrollRegionProps 的 SSR + 客户端测量单测
 * @position 对照官方 `hooks/useScrollRegionProps.ts` 的语义：
 *   - SSR / 未溢出 / 不可滚动 / 有 caller role：不补 role="group" 与默认名；
 *   - 可滚动且内容溢出且无 caller role：role="group" + 译文名称（英文 "Content"）；
 *   - caller 的 role / label 总是胜出并透传；
 *   - 名称随 InternationalizationProvider 的 catalog 翻译。
 *
 * jsdom 没有布局：用 stub 的 computed style + 几何属性模拟测量（与
 * ScrollableArea.test.ts 同一套路）；`window` resize 是 `observeMainOverflow`
 * 监听的重测信号之一。
 */

import {afterEach, describe, expect, it, vi} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, defineComponent, h, nextTick} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {useScrollRegionProps} from './useScrollRegionProps';
import InternationalizationProvider from '../components/InternationalizationProvider/InternationalizationProvider.vue';

interface HarnessProps {
  isScrollable?: boolean;
  role?: string;
  label?: string;
}

/** 测试宿主：把 composable 的 region props 绑到一个 div 上。 */
const Harness = defineComponent({
  props: {
    isScrollable: {type: Boolean, default: true},
    role: {type: String, default: undefined},
    label: {type: String, default: undefined},
  },
  setup(props: HarnessProps) {
    const region = useScrollRegionProps({
      isScrollable: () => props.isScrollable === true,
      role: () => props.role,
      label: () => props.label,
    });
    return () =>
      h(
        'div',
        {
          ref: region.elementRef,
          role: region.role.value,
          'aria-label': region.ariaLabel.value,
        },
        'content',
      );
  },
});

function ssr(props: HarnessProps): Promise<string> {
  const app = createSSRApp({
    render: () => h(Harness, props as Record<string, unknown>),
  });
  return renderToString(app);
}

/**
 * 把元素伪装成一个 block 轴溢出（或不溢出）的可测量滚动盒。
 * jsdom 不做布局，clientHeight/scrollHeight 全是 0，必须实例级覆写。
 */
function mockGeometry(
  el: HTMLElement,
  geometry: {clientHeight?: number; scrollHeight?: number; clientWidth?: number; scrollWidth?: number} = {},
): void {
  const {
    clientHeight = 100,
    scrollHeight = 400,
    clientWidth = 200,
    scrollWidth = 200,
  } = geometry;
  Object.defineProperties(el, {
    isConnected: {value: true, configurable: true},
    clientWidth: {value: clientWidth, configurable: true},
    clientHeight: {value: clientHeight, configurable: true},
    scrollWidth: {value: scrollWidth, configurable: true},
    scrollHeight: {value: scrollHeight, configurable: true},
  });
}

/** horizontal-tb + ltr，block(y) 可滚动、inline(x) 不可滚动的 computed style。 */
function mockComputedStyle(): void {
  vi.spyOn(window, 'getComputedStyle').mockReturnValue({
    display: 'block',
    writingMode: 'horizontal-tb',
    direction: 'ltr',
    overflowX: 'visible',
    overflowY: 'auto',
  } as CSSStyleDeclaration);
}

/** 触发重测（window resize）并等测量帧与重渲染落地。 */
async function remeasure(): Promise<void> {
  window.dispatchEvent(new Event('resize'));
  await new Promise(resolve => setTimeout(resolve, 20));
  await nextTick();
  await nextTick();
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useScrollRegionProps — SSR', () => {
  it('SSR 不测量：可滚动区域不输出 role / aria-label', async () => {
    const html = await ssr({isScrollable: true});
    expect(html).toContain('content');
    expect(html).not.toContain('role=');
    expect(html).not.toContain('aria-label');
  });

  it('SSR：caller 的 role / label 原样透传', async () => {
    const html = await ssr({role: 'main', label: 'Main'});
    expect(html).toContain('role="main"');
    expect(html).toContain('aria-label="Main"');
  });
});

describe('useScrollRegionProps — 客户端测量', () => {
  it('内容溢出时补 role="group" 与默认名 "Content"', async () => {
    mockComputedStyle();
    const wrapper = mount(Harness, {props: {isScrollable: true}});
    const el = wrapper.element as HTMLElement;
    expect(el.getAttribute('role')).toBeNull();
    mockGeometry(el);
    await remeasure();
    expect(el.getAttribute('role')).toBe('group');
    expect(el.getAttribute('aria-label')).toBe('Content');
    wrapper.unmount();
  });

  it('内容不溢出时保持无 role / aria-label', async () => {
    mockComputedStyle();
    const wrapper = mount(Harness, {props: {isScrollable: true}});
    const el = wrapper.element as HTMLElement;
    mockGeometry(el, {scrollHeight: 100});
    await remeasure();
    expect(el.getAttribute('role')).toBeNull();
    expect(el.getAttribute('aria-label')).toBeNull();
    wrapper.unmount();
  });

  it('isScrollable=false 不观察：即使几何溢出也不命名', async () => {
    mockComputedStyle();
    const wrapper = mount(Harness, {props: {isScrollable: false}});
    const el = wrapper.element as HTMLElement;
    mockGeometry(el);
    await remeasure();
    expect(el.getAttribute('role')).toBeNull();
    expect(el.getAttribute('aria-label')).toBeNull();
    wrapper.unmount();
  });

  it('caller role 胜出且不配默认名：区域不被观察', async () => {
    mockComputedStyle();
    const wrapper = mount(Harness, {props: {isScrollable: true, role: 'main'}});
    const el = wrapper.element as HTMLElement;
    mockGeometry(el);
    await remeasure();
    expect(el.getAttribute('role')).toBe('main');
    expect(el.getAttribute('aria-label')).toBeNull();
    wrapper.unmount();
  });

  it('caller label 胜出：溢出时 group 以 caller 名称命名', async () => {
    mockComputedStyle();
    const wrapper = mount(Harness, {props: {isScrollable: true, label: 'Results'}});
    const el = wrapper.element as HTMLElement;
    mockGeometry(el);
    await remeasure();
    expect(el.getAttribute('role')).toBe('group');
    expect(el.getAttribute('aria-label')).toBe('Results');
    wrapper.unmount();
  });

  it('caller role + label 都透传（landmark 语义）', async () => {
    mockComputedStyle();
    const wrapper = mount(Harness, {
      props: {isScrollable: true, role: 'main', label: 'Main content'},
    });
    const el = wrapper.element as HTMLElement;
    mockGeometry(el);
    await remeasure();
    expect(el.getAttribute('role')).toBe('main');
    expect(el.getAttribute('aria-label')).toBe('Main content');
    wrapper.unmount();
  });

  it('isScrollable 动态关闭后撤掉 group 命名', async () => {
    mockComputedStyle();
    const wrapper = mount(Harness, {props: {isScrollable: true}});
    const el = wrapper.element as HTMLElement;
    mockGeometry(el);
    await remeasure();
    expect(el.getAttribute('role')).toBe('group');

    await wrapper.setProps({isScrollable: false});
    await nextTick();
    expect(el.getAttribute('role')).toBeNull();
    expect(el.getAttribute('aria-label')).toBeNull();
    wrapper.unmount();
  });

  it('overflow 消失（内容收缩）后撤掉 group 命名', async () => {
    mockComputedStyle();
    const wrapper = mount(Harness, {props: {isScrollable: true}});
    const el = wrapper.element as HTMLElement;
    mockGeometry(el);
    await remeasure();
    expect(el.getAttribute('role')).toBe('group');

    // 内容收缩到不再溢出：重测后 `overflows` 变 false。
    Object.defineProperty(el, 'scrollHeight', {value: 100, configurable: true});
    await remeasure();
    expect(el.getAttribute('role')).toBeNull();
    expect(el.getAttribute('aria-label')).toBeNull();
    wrapper.unmount();
  });

  it('内容子节点变化触发重测（MutationObserver 路径，无需 resize 信号）', async () => {
    mockComputedStyle();
    const wrapper = mount(Harness, {props: {isScrollable: true}});
    const el = wrapper.element as HTMLElement;
    // 初始不溢出；挂载后的首次测量即使读到几何也不溢出。
    mockGeometry(el, {scrollHeight: 100});
    await remeasure();
    expect(el.getAttribute('role')).toBeNull();

    // 内容增长：子节点插入是 observeMainOverflow 的内容信号之一；
    // 不派发 window resize，仅靠 mutation 路径触发重测。
    Object.defineProperty(el, 'scrollHeight', {value: 400, configurable: true});
    el.appendChild(document.createElement('span'));
    await new Promise(resolve => setTimeout(resolve, 20));
    await nextTick();
    await nextTick();
    expect(el.getAttribute('role')).toBe('group');
    expect(el.getAttribute('aria-label')).toBe('Content');
    wrapper.unmount();
  });

  it('卸载后停止观察（不再更新）', async () => {
    mockComputedStyle();
    const wrapper = mount(Harness, {props: {isScrollable: true}});
    const el = wrapper.element as HTMLElement;
    mockGeometry(el);
    await remeasure();
    expect(el.getAttribute('role')).toBe('group');
    wrapper.unmount();
    // 卸载后再发信号不应抛错（观察器已拆除）。
    window.dispatchEvent(new Event('resize'));
    await new Promise(resolve => setTimeout(resolve, 20));
  });
});

describe('useScrollRegionProps — i18n', () => {
  it('默认名随 InternationalizationProvider 的 catalog 翻译', async () => {
    mockComputedStyle();
    const wrapper = mount(InternationalizationProvider, {
      props: {
        locale: 'fr-FR',
        messages: {
          'fr-FR': {
            '@astryx.scrollRegion.label': 'Contenu',
          },
        },
      },
      slots: {default: () => h(Harness, {isScrollable: true})},
    });
    const el = wrapper.find('div').element as HTMLElement;
    mockGeometry(el);
    await remeasure();
    expect(el.getAttribute('role')).toBe('group');
    expect(el.getAttribute('aria-label')).toBe('Contenu');
    wrapper.unmount();
  });
});
