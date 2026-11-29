// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Layout.test.ts
 * @output Layout 家族（Layout / Header / Content / Footer / Panel）的 SSR + 结构用例
 * @position `node_modules/.bin/vitest run packages/core/src/components/Layout`
 */

import {afterEach, describe, expect, it, vi} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h, nextTick} from 'vue';
import {renderToString} from '@vue/server-renderer';
import Layout from './Layout.vue';
import LayoutHeader from './LayoutHeader.vue';
import LayoutContent from './LayoutContent.vue';
import LayoutFooter from './LayoutFooter.vue';
import LayoutPanel from './LayoutPanel.vue';

async function ssr(component: unknown, props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) {
  const app = createSSRApp({render: () => h(component as never, props, slots)});
  return renderToString(app);
}

describe('Layout', () => {
  it('SSR 冒烟：div.astryx-layout + data-height="fill"', async () => {
    const html = await ssr(Layout, {}, {default: () => 'Content'});
    expect(html).toContain('class="astryx-layout');
    expect(html).toContain('data-height="fill"');
    expect(html).toContain('x-default-marker');
    expect(html).toContain('Content');
  });

  it('height="auto" 反射为 data-height="auto"', async () => {
    const html = await ssr(Layout, {height: 'auto'}, {default: () => 'C'});
    expect(html).toContain('data-height="auto"');
  });

  it('五个槽位按 header → start/content/end → footer 顺序渲染', async () => {
    const html = await ssr(
      Layout,
      {header: 'H', start: 'S', end: 'E', footer: 'F', content: 'C'},
      {},
    );
    const positions = ['H', 'S', 'C', 'E', 'F'].map(text => html.indexOf(`>${text}<`));
    expect(positions.every(index => index >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it('命名插槽优先于字符串 prop', async () => {
    const html = await ssr(
      Layout,
      {header: 'from-prop'},
      {header: () => h('h1', {id: 'slot-header'}, 'from-slot'), default: () => 'C'},
    );
    expect(html).toContain('from-slot');
    expect(html).not.toContain('from-prop');
  });

  it('contentWidth 数字 → inner 上的内联 CSS 变量（无面板时走内部对齐）', async () => {
    const html = await ssr(Layout, {contentWidth: 640}, {default: () => 'C'});
    expect(html).toContain('--layout-content-width:640px');
    expect(html).toContain('--layout-alignment-width:640px');
    // 官方：无面板时 middle 不应用 dynamicStyles.contentWidth（无 --x-maxWidth）
    expect(html).not.toContain('--astryx-layout-content-width-inline');
  });

  it('contentWidth + 双侧面板 → middle 上的内联宽度变量', async () => {
    const html = await ssr(
      Layout,
      {contentWidth: 640, start: 'S', end: 'E', content: 'C'},
      {},
    );
    expect(html).toContain('--astryx-layout-content-width-inline:640px');
  });

  it('padding=0 输出 full-bleed 内部类', async () => {
    const html = await ssr(Layout, {padding: 0}, {default: () => 'C'});
    expect(html).toContain('astryx-layout__layout-styles-full-bleed');
  });

  it('defaultHasDividers 影响 LayoutHeader / LayoutFooter 的 data-divider', () => {
    const wrapper = mount(Layout, {
      props: {defaultHasDividers: true},
      slots: {header: () => h(LayoutHeader, {}, () => 'H'), default: () => 'C'},
    });
    expect(wrapper.find('.astryx-layout-header').attributes('data-divider')).toBe('true');
  });
});

describe('LayoutHeader', () => {
  it('SSR：两层 div + data-divider 只在 true 时输出', async () => {
    const plain = await ssr(LayoutHeader, {}, {default: () => 'H'});
    expect(plain).toContain('class="astryx-layout-header');
    expect(plain).not.toContain('data-divider');
    const divided = await ssr(LayoutHeader, {hasDivider: true}, {default: () => 'H'});
    expect(divided).toContain('data-divider="true"');
  });

  it('role / label 透传', async () => {
    const html = await ssr(LayoutHeader, {role: 'banner', label: 'Site'}, {default: () => 'H'});
    expect(html).toContain('role="banner"');
    expect(html).toContain('aria-label="Site"');
  });

  it('height 数字 → 内联 CSS 变量', async () => {
    const html = await ssr(LayoutHeader, {height: 64}, {default: () => 'H'});
    expect(html).toContain('--astryx-layout-header-height:64px');
  });
});

describe('LayoutContent', () => {
  it('SSR：单根 astryx-layout-content；SSR 不输出 role（无 caller role）', async () => {
    const html = await ssr(LayoutContent, {}, {default: () => 'C'});
    expect(html).toContain('class="astryx-layout-content');
    expect(html).not.toContain('role="group"');
  });

  it('caller role/label 透传；isScrollable=false 无 scrollable 类', async () => {
    const html = await ssr(LayoutContent, {role: 'main', label: 'Main', isScrollable: false}, {default: () => 'C'});
    expect(html).toContain('role="main"');
    expect(html).toContain('aria-label="Main"');
    expect(html).not.toContain('astryx-layout__layout-content-styles-scrollable');
  });
});

// ===========================================================================
// LayoutContent 滚动区域命名（官方 hooks/useScrollRegionProps.ts）：
// 可滚动且内容溢出且无 caller role 时，region 是 caller label（或译文
// "Content"）命名的 group。jsdom 没有布局：stub computed style + 实例级
// 几何属性（与 ScrollableArea.test.ts 同一套路）；window resize 触发重测。
// ===========================================================================
describe('LayoutContent — 滚动区域命名（客户端测量）', () => {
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

  it('默认 isScrollable：溢出时补 role="group" + aria-label 译文 "Content"', async () => {
    mockComputedStyle();
    const wrapper = mount(LayoutContent, {slots: {default: () => 'C'}});
    const el = wrapper.element as HTMLElement;
    expect(el.getAttribute('role')).toBeNull();
    mockGeometry(el);
    await remeasure();
    expect(el.getAttribute('role')).toBe('group');
    expect(el.getAttribute('aria-label')).toBe('Content');
    wrapper.unmount();
  });

  it('内容不溢出时不补 role/aria-label', async () => {
    mockComputedStyle();
    const wrapper = mount(LayoutContent, {slots: {default: () => 'C'}});
    const el = wrapper.element as HTMLElement;
    mockGeometry(el, {scrollHeight: 100});
    await remeasure();
    expect(el.getAttribute('role')).toBeNull();
    expect(el.getAttribute('aria-label')).toBeNull();
    wrapper.unmount();
  });

  it('caller role（main）胜出：不配默认名、区域不观察', async () => {
    mockComputedStyle();
    const wrapper = mount(LayoutContent, {
      props: {role: 'main'},
      slots: {default: () => 'C'},
    });
    const el = wrapper.element as HTMLElement;
    mockGeometry(el);
    await remeasure();
    expect(el.getAttribute('role')).toBe('main');
    expect(el.getAttribute('aria-label')).toBeNull();
    wrapper.unmount();
  });

  it('caller label 胜出：溢出时 group 以 caller 名称命名', async () => {
    mockComputedStyle();
    const wrapper = mount(LayoutContent, {
      props: {label: 'Main body'},
      slots: {default: () => 'C'},
    });
    const el = wrapper.element as HTMLElement;
    mockGeometry(el);
    await remeasure();
    expect(el.getAttribute('role')).toBe('group');
    expect(el.getAttribute('aria-label')).toBe('Main body');
    wrapper.unmount();
  });

  it('isScrollable=false 不观察：几何溢出也不命名', async () => {
    mockComputedStyle();
    const wrapper = mount(LayoutContent, {
      props: {isScrollable: false},
      slots: {default: () => 'C'},
    });
    const el = wrapper.element as HTMLElement;
    mockGeometry(el);
    await remeasure();
    expect(el.getAttribute('role')).toBeNull();
    expect(el.getAttribute('aria-label')).toBeNull();
    wrapper.unmount();
  });
});

describe('LayoutFooter', () => {
  it('SSR + hasDivider + 尺寸变量', async () => {
    const html = await ssr(LayoutFooter, {hasDivider: true, height: 48}, {default: () => 'F'});
    expect(html).toContain('class="astryx-layout-footer');
    expect(html).toContain('data-divider="true"');
    expect(html).toContain('--astryx-layout-footer-height:48px');
  });
});

describe('LayoutPanel', () => {
  it('SSR：单根 astryx-layout-panel；width 数字 → 内联变量', async () => {
    const html = await ssr(LayoutPanel, {width: 240}, {default: () => 'P'});
    expect(html).toContain('class="astryx-layout-panel');
    expect(html).toContain('--astryx-layout-panel-width:240px');
  });

  it('width=0 输出 zero-width 类', async () => {
    const html = await ssr(LayoutPanel, {width: 0}, {default: () => 'P'});
    expect(html).toContain('astryx-layout__zero-width');
  });

  it('在 Layout 的 start 槽位时按 start 面板样式（dividerEND）', async () => {
    const wrapper = mount(Layout, {
      slots: {
        start: () => h(LayoutPanel, {hasDivider: true, width: 200}, () => 'P'),
        default: () => 'C',
      },
    });
    const panel = wrapper.find('.astryx-layout-panel');
    expect(panel.classes()).toContain('astryx-layout__divider-end');
  });
});
