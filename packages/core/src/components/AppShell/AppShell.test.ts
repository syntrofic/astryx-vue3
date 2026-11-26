// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file AppShell.test.ts
 * @output AppShell 的 SSR 冒烟 + 关键结构/行为用例
 * @position `node_modules/.bin/vitest run packages/core/src/components/AppShell`
 */

import {afterEach, describe, expect, it, vi} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h, nextTick} from 'vue';
import {renderToString} from '@vue/server-renderer';
import AppShell from './AppShell.vue';
import {useAppShellMobile} from './AppShellMobileContext';
import TopNav from '../TopNav/TopNav.vue';
import SideNav from '../SideNav/SideNav.vue';

async function ssr(props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) {
  const app = createSSRApp({render: () => h(AppShell, props as never, slots)});
  return renderToString(app);
}

/** 客户端挂载（移动布局的抽屉要等 onMounted 后的第二帧）。 */
function mountShell(
  props: Record<string, unknown> = {},
  slots: Record<string, unknown> = {},
) {
  return mount(AppShell, {
    props: props as never,
    slots: {default: () => 'Main', ...slots},
    attachTo: document.body,
  });
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('AppShell', () => {
  it('SSR 冒烟：根元素 astryx-app-shell + data-variant="elevated"', async () => {
    const html = await ssr({}, {default: () => 'Main'});
    expect(html).toContain('class="astryx-app-shell');
    expect(html).toContain('data-variant="elevated"');
    expect(html).toContain('Main');
  });

  it('skip link 指向 main 的固定 id（最外层 shell）', async () => {
    const html = await ssr({}, {default: () => 'Main'});
    expect(html).toContain('href="#astryx-app-shell-main"');
    expect(html).toContain('data-testid="skip-to-content"');
    expect(html).toContain('id="astryx-app-shell-main"');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('role="main"');
  });

  it('每个 variant 反射 data-variant，并渲染 header/panel 区域', async () => {
    for (const variant of ['wash', 'surface', 'section', 'elevated'] as const) {
      const html = await ssr(
        {variant, topNav: 'Top', sideNav: 'Side', banner: 'Banner'},
        {default: () => 'Main'},
      );
      expect(html).toContain(`class="astryx-app-shell`);
      expect(html).toContain(`data-variant="${variant}"`);
      expect(html).toContain('role="banner"');
      expect(html).toContain('astryx-app-shell-sidenav');
      expect(html).toContain('astryx-layout-header');
      expect(html).toContain('Banner');
    }
  });

  it('section variant 给 header 画分隔线（data-divider）', async () => {
    const html = await ssr({variant: 'section', topNav: 'Top'}, {default: () => 'Main'});
    expect(html).toContain('data-divider="true"');
  });

  it('height=auto 时不测量主内容滚动，主内容仍渲染', async () => {
    const html = await ssr({height: 'auto', sideNav: 'Side'}, {default: () => 'Main'});
    expect(html).toContain('Main');
    // main 始终 tabindex=-1（溢出后客户端才改为 0）
    expect(html).toContain('tabindex="-1"');
  });

  it('elevated + topNav + 内联 sideNav 时渲染 elevated backdrop', async () => {
    const html = await ssr({topNav: 'Top', sideNav: 'Side'}, {default: () => 'Main'});
    expect(html).toContain('astryx-app-shell__elevated-backdrop');
  });

  it('无 nav 时不渲染 header / sideNav', async () => {
    const html = await ssr({}, {default: () => 'Main'});
    expect(html).not.toContain('astryx-app-shell-header');
    expect(html).not.toContain('astryx-app-shell-sidenav');
  });

  it('mobileNav=false 不影响桌面布局', async () => {
    const html = await ssr(
      {topNav: 'Top', sideNav: 'Side', mobileNav: false},
      {default: () => 'Main'},
    );
    expect(html).toContain('astryx-app-shell-sidenav');
    expect(html).not.toContain('mobile-nav-toggle');
  });

  it('mobileNav 自定义内容通过 #mobileNav 插槽渲染', async () => {
    const html = await ssr(
      {mobileNav: false},
      {default: () => 'Main', mobileNav: () => h('aside', {class: 'custom-drawer'}, 'Drawer')},
    );
    expect(html).toContain('custom-drawer');
  });

  it('AppShellMobileContext 暴露移动状态与 toggle 方法', () => {
    let context: ReturnType<typeof useAppShellMobile> | undefined;
    const Probe = {
      setup() {
        context = useAppShellMobile();
        return () => null;
      },
    };
    mount({
      render: () => h(AppShell, {}, {default: () => h(Probe)}),
    });
    expect(context).toBeDefined();
    expect(context?.isMobile).toBe(false);
    expect(context?.isMobileNavOpen).toBe(false);
    expect(typeof context?.toggleMobileNav).toBe('function');
    expect(context?.mobileNavId).toBeTruthy();
  });

  // ===========================================================================
  // AppShell ↔ TopNav / MobileNav 接线（移动断点下的官方渲染路径）
  // ===========================================================================
  it('SSR 不渲染自动移动抽屉（对齐官方 Activity(hidden) 的 SSR 输出）', async () => {
    const html = await ssr(
      {topNav: 'Top', sideNav: 'Side', mobileNav: {defaultIsMobile: true}},
      {default: () => 'Main'},
    );
    expect(html).not.toContain('astryx-mobile-nav');
    expect(html).not.toContain('mobile-nav-toggle');
  });

  it('移动布局：TopNav 走 mobile-bar（TopNavRenderContext）并渲染正式 MobileNavToggle', async () => {
    const wrapper = mountShell(
      {mobileNav: {defaultIsMobile: true}},
      {topNav: () => h(TopNav, {heading: 'App'}, {default: () => 'Home'})},
    );
    await nextTick();
    await nextTick();
    const html = wrapper.html();
    // 官方 themeProps('top-nav', {mode: 'mobile-bar'}) → data-mode
    expect(html).toContain('data-mode="mobile-bar"');
    expect(html).not.toContain('astryx-top-nav__left-section');
    const toggle = wrapper.find('[data-testid="mobile-nav-toggle"]');
    expect(toggle.exists()).toBe(true);
    expect(toggle.attributes('aria-label')).toBe('Open navigation');
    expect(toggle.attributes('aria-expanded')).toBe('false');
    // 自动抽屉（客户端挂载）里是 TopNav 的 drawer 形态 = 真正的 MobileNav dialog
    const dialog = wrapper.find('dialog.astryx-mobile-nav');
    expect(dialog.exists()).toBe(true);
    expect(toggle.attributes('aria-controls')).toBe(dialog.attributes('id'));
    expect(dialog.html()).toContain('astryx-top-nav__drawer-items');
    expect(dialog.html()).toContain('Home');
    wrapper.unmount();
  });

  it('默认在实际移动断点启用自动导航，并尊重显式 false', async () => {
    const matchMedia = vi.fn((media: string) => ({
      media,
      matches: media.startsWith('(width < '),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    vi.stubGlobal('matchMedia', matchMedia);
    try {
      const topNav = () => h(TopNav, {heading: 'App'}, {default: () => 'Home'});
      const wrapper = mountShell({}, {topNav});
      try {
        await nextTick();
        await nextTick();
        expect(wrapper.get('nav').attributes('data-mode')).toBe('mobile-bar');
        expect(wrapper.get('[data-testid="mobile-nav-toggle"]').attributes('aria-expanded')).toBe('false');
        await wrapper.setProps({mobileNav: false});
        expect(wrapper.find('[data-testid="mobile-nav-toggle"]').exists()).toBe(false);
      } finally {
        wrapper.unmount();
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('移动布局：点击自动 toggle 打开抽屉，关闭按钮关闭并恢复 aria-expanded', async () => {
    const wrapper = mountShell(
      {mobileNav: {defaultIsMobile: true}},
      {topNav: () => h(TopNav, {heading: 'App'}, {default: () => 'Home'})},
    );
    await nextTick();
    await nextTick();
    const toggle = wrapper.find('[data-testid="mobile-nav-toggle"]');
    expect(toggle.attributes('aria-expanded')).toBe('false');
    await toggle.trigger('click');
    await nextTick();
    await nextTick();
    const dialog = wrapper.find('dialog');
    // jsdom 无 showModal：MobileNav 回退到 open 属性（真实浏览器走 showModal 顶层）
    expect(dialog.attributes('open')).toBeDefined();
    expect(wrapper.find('[data-testid="mobile-nav-toggle"]').attributes('aria-expanded')).toBe('true');
    // 抽屉 header 的关闭按钮 → appShellMobile.closeMobileNav()。上游注释明确：
    // 关闭状态立即翻转，但 dialog 会保留到 MobileNav 退场结束后再 close。
    vi.useFakeTimers();
    await dialog.find('button').trigger('click');
    await nextTick();
    await nextTick();
    expect(wrapper.find('[data-testid="mobile-nav-toggle"]').attributes('aria-expanded')).toBe('false');
    // dialog 可能在退场期间短暂保留 open；推进过上上游最大关闭延迟后必须关闭。
    await vi.advanceTimersByTimeAsync(600);
    await nextTick();
    expect(wrapper.find('dialog').attributes('open')).toBeUndefined();
    vi.useRealTimers();
    wrapper.unmount();
  });

  it('桌面布局：TopNav 保持完整顶栏，无自动 toggle / 抽屉', async () => {
    const wrapper = mountShell({}, {topNav: () => h(TopNav, {heading: 'App'}, {default: () => 'Home'})});
    await nextTick();
    await nextTick();
    expect(wrapper.find('[data-testid="mobile-nav-toggle"]').exists()).toBe(false);
    expect(wrapper.find('dialog').exists()).toBe(false);
    expect(wrapper.html()).toContain('astryx-top-nav__base');
    expect(wrapper.html()).not.toContain('data-mode="mobile-bar"');
    wrapper.unmount();
  });

  it('移动 sideNav-only：自动顶栏渲染正式 MobileNavToggle（无占位 Button）', async () => {
    const wrapper = mountShell(
      {mobileNav: {defaultIsMobile: true}},
      {sideNav: () => h('div', {class: 'side-items'}, 'Side')},
    );
    await nextTick();
    await nextTick();
    const toggles = wrapper.findAll('[data-testid="mobile-nav-toggle"]');
    expect(toggles).toHaveLength(1);
    expect(toggles[0]!.attributes('aria-label')).toBe('Open navigation');
    expect(toggles[0]!.attributes('aria-expanded')).toBe('false');
    // 点击走 AppShellMobileContext 的 toggleMobileNav（抽屉本体等 SideNav drawer 形态）
    await toggles[0]!.trigger('click');
    await nextTick();
    expect(wrapper.find('[data-testid="mobile-nav-toggle"]').attributes('aria-expanded')).toBe('true');
    wrapper.unmount();
  });

  it('移动 sideNav-only：自动抽屉以 SideNav drawer 形态渲染（SideNav 自己渲染 MobileNav）', async () => {
    const wrapper = mountShell(
      {mobileNav: {defaultIsMobile: true}},
      {sideNav: () => h(SideNav, {header: 'Nav'}, {default: () => 'Side items'})},
    );
    await nextTick();
    await nextTick();
    const dialog = wrapper.find('dialog.astryx-mobile-nav');
    expect(dialog.exists()).toBe(true);
    expect(dialog.html()).toContain('Side items');
    expect(dialog.html()).toContain('Nav');
    const toggle = wrapper.find('[data-testid="mobile-nav-toggle"]');
    expect(toggle.attributes('aria-controls')).toBe(dialog.attributes('id'));
    wrapper.unmount();
  });

  it('移动 sideNav-only：顶栏以 SideNav topbar 形态渲染（无嵌套 nav）', async () => {
    const wrapper = mountShell(
      {mobileNav: {defaultIsMobile: true}},
      {
        sideNav: () =>
          h(SideNav, {header: 'Nav', footerIcons: 'FI'}, {default: () => 'Side items'}),
      },
    );
    await nextTick();
    await nextTick();
    const topbar = wrapper.find('.astryx-side-nav__topbar');
    expect(topbar.exists()).toBe(true);
    expect(topbar.attributes('data-mode')).toBe('topbar');
    expect(topbar.html()).toContain('Nav');
    expect(topbar.html()).toContain('FI');
    // 桌面侧栏在移动断点下不渲染
    expect(wrapper.find('nav.astryx-side-nav').exists()).toBe(false);
    wrapper.unmount();
  });

  it('mobileNav.hasToggle=false：不自动放置 toggle，但抽屉仍挂载', async () => {
    const wrapper = mountShell(
      {mobileNav: {defaultIsMobile: true, hasToggle: false}},
      {topNav: () => h(TopNav, {heading: 'App'}, {default: () => 'Home'})},
    );
    await nextTick();
    await nextTick();
    expect(wrapper.find('[data-testid="mobile-nav-toggle"]').exists()).toBe(false);
    expect(wrapper.find('dialog.astryx-mobile-nav').exists()).toBe(true);
    wrapper.unmount();
  });

  it('自定义 #mobileNav 插槽：TopNav 保持完整顶栏且不渲染自动抽屉/toggle', async () => {
    const wrapper = mountShell(
      {mobileNav: {defaultIsMobile: true}},
      {
        topNav: () => h(TopNav, {heading: 'App'}, {default: () => 'Home'}),
        mobileNav: () => h('aside', {class: 'custom-drawer'}, 'Drawer'),
      },
    );
    await nextTick();
    await nextTick();
    expect(wrapper.html()).toContain('custom-drawer');
    expect(wrapper.find('dialog').exists()).toBe(false);
    expect(wrapper.find('[data-testid="mobile-nav-toggle"]').exists()).toBe(false);
    expect(wrapper.html()).toContain('astryx-top-nav__base');
    wrapper.unmount();
  });

  it('mobileNav.content：移动布局渲染自定义抽屉内容（官方 shouldRenderConfigContent）', async () => {
    const wrapper = mountShell(
      {topNav: 'Top', mobileNav: {defaultIsMobile: true, content: 'Custom drawer'}},
      {},
    );
    await nextTick();
    await nextTick();
    expect(wrapper.html()).toContain('Custom drawer');
    expect(wrapper.find('dialog').exists()).toBe(false);
    wrapper.unmount();
  });

  it('受控 isOpen：挂载即打开抽屉（官方 controlled mobileNav）', async () => {
    const changes: boolean[] = [];
    const wrapper = mountShell(
      {mobileNav: {defaultIsMobile: true, isOpen: true, onOpenChange: (open: boolean) => changes.push(open)}},
      {topNav: () => h(TopNav, {heading: 'App'}, {default: () => 'Home'})},
    );
    await nextTick();
    await nextTick();
    expect(wrapper.find('dialog').attributes('open')).toBeDefined();
    expect(wrapper.find('[data-testid="mobile-nav-toggle"]').attributes('aria-expanded')).toBe('true');
    // 关闭走 onOpenChange(false)（受控状态由调用方决定）
    await wrapper.find('dialog button').trigger('click');
    await nextTick();
    await nextTick();
    expect(changes).toContain(false);
    wrapper.unmount();
  });

  it('TopNav + SideNav：SideNav 经 TopNavMobileContentContext 进入同一个移动抽屉', async () => {
    const wrapper = mountShell(
      {mobileNav: {defaultIsMobile: true}},
      {
        topNav: () => h(TopNav, {heading: 'App', endContent: 'End'}),
        sideNav: () => h('div', {class: 'side-items'}, 'Side'),
      },
    );
    await nextTick();
    await nextTick();
    // 无 TopNav 条目时，SideNav 抽屉内容也让 mobile-bar 出现自动 toggle（官方 hasMobileDrawerContent）
    const toggle = wrapper.find('[data-testid="mobile-nav-toggle"]');
    expect(toggle.exists()).toBe(true);
    const dialog = wrapper.find('dialog');
    expect(dialog.exists()).toBe(true);
    expect(dialog.html()).toContain('side-items');
    expect(dialog.html()).toContain('Side');
    // 官方 drawer 模式只渲染 start/center 条目 + mobile content，不含 endContent
    expect(dialog.html()).not.toContain('End');
    expect(wrapper.find('nav[data-mode="mobile-bar"]').html()).toContain('End');
    wrapper.unmount();
  });
});

// ===========================================================================
// 折叠侧栏的内容列动画（P1-M2：共享 motion animator + `springs.settle` 角色）
// ===========================================================================
describe('AppShell — 折叠侧栏内容列动画（共享 motion）', () => {
  /** 记录并手动触发回调的 ResizeObserver（jsdom 没有原生实现）。 */
  class FakeResizeObserver {
    static instances: FakeResizeObserver[] = [];
    readonly observed = new Set<Element>();
    private readonly callback: ResizeObserverCallback;
    constructor(callback: ResizeObserverCallback) {
      this.callback = callback;
      FakeResizeObserver.instances.push(this);
    }
    observe(target: Element): void {
      this.observed.add(target);
    }
    unobserve(target: Element): void {
      this.observed.delete(target);
    }
    disconnect(): void {
      this.observed.clear();
    }
    trigger(): void {
      this.callback(
        [...this.observed].map(target => ({target}) as ResizeObserverEntry),
        this as unknown as ResizeObserver,
      );
    }
  }

  const originalRect = HTMLElement.prototype.getBoundingClientRect;

  afterEach(() => {
    HTMLElement.prototype.getBoundingClientRect = originalRect;
    FakeResizeObserver.instances = [];
    vi.unstubAllGlobals();
  });

  function rect(left: number, width: number): DOMRect {
    return {
      x: left,
      y: 0,
      left,
      right: left + width,
      top: 0,
      bottom: 600,
      width,
      height: 600,
      toJSON: () => ({}),
    } as DOMRect;
  }

  it('rail 折叠后内容列从旧位置（反向 translate）交给共享 animator 归零', async () => {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    const boxes = new WeakMap<Element, DOMRect>();
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      return boxes.get(this) ?? originalRect.call(this);
    };

    const wrapper = mountShell({sideNav: () => h('div', 'Side')});
    await nextTick();

    const rail = wrapper.find('.astryx-app-shell-sidenav').element as HTMLElement;
    const main = wrapper.find('.astryx-layout-content').element as HTMLElement;
    // 官方 columnOf：main 向上走到「父元素同时包含 rail」的那一列。
    let column: HTMLElement = main;
    while (column.parentElement != null && !column.parentElement.contains(rail)) {
      column = column.parentElement;
    }
    expect(column).not.toBe(main);

    // 展开态：rail 260px，内容列左端 260px；第一次回调只建立基线。
    boxes.set(rail, rect(0, 260));
    boxes.set(column, rect(260, 900));
    // 观察 rail 的 RO 有两个（LayoutPanel 自身 + AppShell 的 rail motion），两个都触发。
    const observers = FakeResizeObserver.instances.filter(entry =>
      entry.observed.has(rail),
    );
    expect(observers.length).toBeGreaterThanOrEqual(1);
    for (const entry of observers) entry.trigger();
    expect(column.style.translate).toBe('');

    // 折叠态：rail 48px，内容列左端 48px → 反向补偿 212px，再动画归零。
    boxes.set(rail, rect(0, 48));
    boxes.set(column, rect(48, 900));
    for (const entry of observers) entry.trigger();
    expect(column.style.translate).toBe('212px');

    wrapper.unmount();
  });
});
