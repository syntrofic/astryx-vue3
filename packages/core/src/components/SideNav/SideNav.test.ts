// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file SideNav.test.ts
 * @output SideNav 家族（SideNav / Section / Item / CollapseButton）的 SSR + 交互用例
 */

import {afterEach, describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {computed, createSSRApp, h, nextTick, provide} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {SideNavRenderContext, type SideNavRenderMode} from './sideNavContexts';
import SideNav from './SideNav.vue';
import SideNavSection from './SideNavSection.vue';
import SideNavItem from './SideNavItem.vue';
import SideNavCollapseButton from './SideNavCollapseButton.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

async function ssr(component: unknown, props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) {
  const app = createSSRApp({render: () => h(component as never, props, slots)});
  return renderToString(app);
}

describe('SideNav', () => {
  it('SSR 冒烟：nav.astryx-side-nav[role=navigation][aria-label]', async () => {
    const html = await ssr(SideNav, {}, {default: () => 'Items'});
    expect(html).toContain('class="astryx-side-nav');
    expect(html).toContain('role="navigation"');
    expect(html).toContain('aria-label="Side navigation"');
    expect(html).toContain('Items');
  });

  it('header/topContent/footer/footerIcons 各区域按顺序渲染', async () => {
    const html = await ssr(
      SideNav,
      {header: 'H', topContent: 'TC', footer: 'F', footerIcons: 'FI'},
      {default: () => 'Items'},
    );
    const positions = ['H', 'TC', 'Items', 'F', 'FI'].map(text => html.indexOf(`>${text}<`));
    expect(positions.every(index => index >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it('collapsible 渲染内置折叠按钮；hasButton:false 不渲染', async () => {
    const withButton = await ssr(SideNav, {collapsible: true}, {default: () => 'I'});
    expect(withButton).toContain('aria-label="Collapse sidebar"');
    const without = await ssr(SideNav, {collapsible: {hasButton: false}}, {default: () => 'I'});
    expect(without).not.toContain('Collapse sidebar');
  });

  it('默认折叠时按钮文案为 Expand sidebar', async () => {
    const html = await ssr(SideNav, {collapsible: {defaultIsCollapsed: true}}, {default: () => 'I'});
    expect(html).toContain('aria-label="Expand sidebar"');
  });
});

describe('SideNavSection', () => {
  it('SSR：role=group + aria-labelledby 指向标题', async () => {
    const html = await ssr(SideNavSection, {title: 'Main'}, {default: () => 'Item'});
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-labelledby=');
    expect(html).toContain('Main');
  });

  it('isHeaderHidden 用 VisuallyHidden 渲染标题（仍在 DOM）', async () => {
    const html = await ssr(SideNavSection, {title: 'Main', isHeaderHidden: true}, {default: () => 'Item'});
    expect(html).toContain('astryx-visually-hidden__clip');
    expect(html).toContain('Main');
  });
});

describe('SideNavItem', () => {
  it('href → <a>，无 href → <button type=button>', async () => {
    const link = await ssr(SideNavItem, {label: 'Home', href: '/home'});
    expect(link).toContain('<a');
    expect(link).toContain('href="/home"');
    const button = await ssr(SideNavItem, {label: 'Home'});
    expect(button).toContain('<button');
    expect(button).toContain('type="button"');
  });

  it('isSelected → aria-current=page + data-selected=selected', async () => {
    const html = await ssr(SideNavItem, {label: 'Home', isSelected: true});
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('data-selected="selected"');
  });

  it('isDisabled → <button aria-disabled=true> + data-disabled', async () => {
    const html = await ssr(SideNavItem, {label: 'Home', isDisabled: true, href: '/home'});
    expect(html).toContain('<button');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('data-disabled="disabled"');
  });

  it('size 反射 data-size（默认 md）', async () => {
    expect(await ssr(SideNavItem, {label: 'Home'})).toContain('data-size="md"');
    expect(await ssr(SideNavItem, {label: 'Home', size: 'sm'})).toContain('data-size="sm"');
  });

  it('children 渲染为 role=group 的嵌套子组', async () => {
    const html = await ssr(SideNavItem, {label: 'Parent'}, {default: () => 'Child'});
    expect(html).toContain('role="group"');
    expect(html).toContain('Child');
  });
});

describe('SideNavCollapseButton', () => {
  it('不在可折叠 SideNav 内时渲染 null', async () => {
    const html = await ssr(SideNavCollapseButton, {});
    expect(html).not.toContain('<button');
  });

  it('在可折叠 SideNav 内渲染 icon-only 按钮，点击切换状态', async () => {
    const wrapper = mount(SideNav, {
      props: {collapsible: {defaultIsCollapsed: true}, header: 'H'},
      slots: {
        header: () => h(SideNavCollapseButton),
        default: () => 'I',
      },
    });
    const button = wrapper.find('button');
    expect(button.exists()).toBe(true);
    expect(button.attributes('aria-label')).toBe('Expand sidebar');
    await button.trigger('click');
    expect(wrapper.find('button').attributes('aria-label')).toBe('Collapse sidebar');
  });
});

// ===== P4 接线：resizable（Resizable 模块） =====
describe('SideNav resizable 接线', () => {
  it('resizable 渲染可裁剪容器 + 叠加 ResizeHandle，宽度由 region 驱动', async () => {
    const html = await ssr(SideNav, {resizable: true}, {default: () => 'Items'});
    expect(html).toContain('astryx-side-nav__resizable-container');
    expect(html).toContain('data-testid="astryx-sidenav-resize-handle"');
    expect(html).toContain('role="separator"');
    expect(html).toContain('aria-label="Resize sidebar"');
    // 官方 `resizableNavStyle`：inline width = region.size
    expect(html).toMatch(/style="[^"]*width:\s*260px/);
    // 手柄是 nav 的兄弟节点（容器内、nav 之后）
    expect(html.indexOf('astryx-side-nav__resizable-container')).toBeLessThan(
      html.indexOf('<nav'),
    );
    expect(html.indexOf('astryx-sidenav-resize-handle')).toBeGreaterThan(
      html.indexOf('</nav>'),
    );
    expect(html).toContain('aria-controls="');
  });

  it('配置 defaultWidth/minWidth/maxWidth 驱动宽度与 separator 的 aria-valuenow/min/max', async () => {
    const html = await ssr(
      SideNav,
      {resizable: {defaultWidth: 300, minWidth: 200, maxWidth: 400}},
      {default: () => 'I'},
    );
    expect(html).toContain('width:300px');
    expect(html).toContain('aria-valuenow="300"');
    expect(html).toContain('aria-valuemin="200"');
    expect(html).toContain('aria-valuemax="400"');
  });

  it('折叠时不渲染手柄，nav 不写 inline 宽度且带 collapsed 类', async () => {
    const html = await ssr(SideNav, {resizable: {defaultIsCollapsed: true}}, {default: () => 'I'});
    expect(html).not.toContain('astryx-sidenav-resize-handle');
    expect(html).not.toContain('width:260px');
    expect(html).toContain('astryx-side-nav__side-nav-styles-root-collapsed');
  });

  it('resizable 自带折叠状态时接管 collapsible（resizable wins）', async () => {
    const html = await ssr(
      SideNav,
      {resizable: {defaultIsCollapsed: true}, collapsible: true},
      {default: () => 'I'},
    );
    expect(html).toContain('aria-label="Expand sidebar"');
  });

  it('把 useResizable 的区域输出作为 resizable（调用方拥有宽度/折叠）', async () => {
    const {useResizable} = await import('../Resizable');
    const wrapper = mount({
      setup() {
        const region = useResizable({defaultSize: 320, minSize: 200, maxSize: 600});
        return () =>
          h(
            SideNav,
            {resizable: region},
            {default: () => 'I'},
          );
      },
    });
    expect(wrapper.html()).toMatch(/width:\s*320px/);
    expect(wrapper.find('[role="separator"]').attributes('aria-valuenow')).toBe('320');
  });
});

// ===== P4 接线：AppShell 移动渲染形态（topbar / drawer / drawer-content） =====
async function ssrInRenderMode(
  mode: SideNavRenderMode,
  props: Record<string, unknown> = {},
  slots: Record<string, unknown> = {},
) {
  const app = createSSRApp({
    setup() {
      provide(SideNavRenderContext, computed<SideNavRenderMode>(() => mode));
      return () => h(SideNav, props, slots);
    },
  });
  return renderToString(app);
}

describe('SideNav 渲染形态接线', () => {
  it('topbar：横向 div + data-mode=topbar，header/footerIcons 在内，无 nav', async () => {
    const html = await ssrInRenderMode(
      'topbar',
      {header: 'H', footerIcons: 'FI'},
      {default: () => 'Items'},
    );
    expect(html).toContain('astryx-side-nav__topbar');
    expect(html).toContain('data-mode="topbar"');
    expect(html).toContain('astryx-side-nav__topbar-icons');
    expect(html).toContain('>H<');
    expect(html).toContain('>FI<');
    expect(html).not.toContain('<nav');
    // topbar 只渲染 heading + footerIcons，不渲染滚动内容
    expect(html).not.toContain('Items');
  });

  it('drawer-content：只渲染条目（无 nav/dialog 外壳），footer 进抽屉底区', async () => {
    const html = await ssrInRenderMode(
      'drawer-content',
      {topContent: 'TC', footer: 'F', footerIcons: 'FI'},
      {default: () => 'Items'},
    );
    expect(html).not.toContain('<nav');
    expect(html).not.toContain('<dialog');
    expect(html).not.toMatch(/class="astryx-side-nav /);
    expect(html).toContain('astryx-side-nav__drawer-footer');
    expect(html).toContain('astryx-side-nav__drawer-footer-icons');
    const order = ['TC', 'Items', 'F', 'FI'].map(text => html.indexOf(`>${text}<`));
    expect(order.every(index => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('drawer：SideNav 自己渲染 MobileNav 抽屉（header + 内容）', async () => {
    const html = await ssrInRenderMode(
      'drawer',
      {header: 'H', footer: 'F'},
      {default: () => 'Items'},
    );
    expect(html).toContain('astryx-mobile-nav');
    expect(html).toContain('<dialog');
    expect(html).toContain('>H<');
    expect(html).toContain('Items');
    expect(html).toContain('astryx-side-nav__drawer-footer');
  });
});

// ===== 折叠 rail 子菜单：官方 bare usePopover 双层结构（SideNavItem.tsx 681-754） =====
describe('SideNavItem 折叠 rail 子菜单', () => {
  const railIcon = h('svg', {viewBox: '0 0 24 24', width: 24, height: 24});

  async function mountRailItem() {
    const wrapper = mount(SideNav, {
      props: {collapsible: {defaultIsCollapsed: true}},
      slots: {
        default: () => [
          h(SideNavItem, {label: 'Parent', icon: railIcon}, {
            default: () => [
              h(SideNavItem, {label: 'Alpha', href: '/a'}),
              h(SideNavItem, {label: 'Beta', href: '/b'}),
            ],
          }),
        ],
      },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    return wrapper;
  }
  const wait = async (ms = 60) => {
    await new Promise(resolve => setTimeout(resolve, ms));
    await nextTick();
  };
  const trigger = () => document.querySelector<HTMLElement>('button[aria-haspopup="dialog"]')!;
  const layer = () => document.querySelector<HTMLElement>('[data-astryx-layer-root]');
  const surface = () => document.querySelector<HTMLElement>('.astryx-popover');

  it('trigger：aria-haspopup=dialog + aria-expanded/controls 指向 Layer id；无 popovertarget', async () => {
    const wrapper = await mountRailItem();
    const button = trigger();
    expect(button).not.toBeNull();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    const layerId = button.getAttribute('aria-controls');
    expect(layerId).toBeTruthy();
    // aria-controls 指向外层定位 Layer（官方 `aria-controls: layer.id`），不是内层表面。
    expect(layer()?.id).toBe(layerId);
    expect(button.hasAttribute('popovertarget')).toBe(false);
    wrapper.unmount();
  });

  it('bare 结构：Layer 携带 popover-gap；无 match-trigger/viewport-fit/padding/入场类；表面无 id、tabindex=-1', async () => {
    const wrapper = await mountRailItem();
    const box = layer();
    expect(box).not.toBeNull();
    // 官方 popoverGap 是 render 级 xstyle，落在外层定位 Layer 上。
    expect(box!.classList.contains('astryx-side-nav__popover-gap')).toBe(true);
    // bare usePopover 无公共 Popover 呈现附加。
    expect(box!.classList.contains('astryx-popover--match-trigger')).toBe(false);
    const inner = surface();
    expect(inner).not.toBeNull();
    expect(inner!.classList.contains('astryx-popover--viewport-fit')).toBe(false);
    expect(inner!.className).not.toMatch(/astryx-popover--padding/);
    expect(inner!.className).not.toMatch(/astryx-popover--enter/);
    // 官方 contentRef div 无 id；tabindex=-1 恒定由 role=dialog 配置。
    expect(inner!.id).toBe('');
    expect(inner!.getAttribute('tabindex')).toBe('-1');
    // 内容：label 标题 + popoverSurface 包裹的子条目。
    expect(inner!.querySelector('.astryx-side-nav__popover-header')?.textContent).toBe('Parent');
    expect(inner!.querySelector('.astryx-side-nav__popover-surface')).not.toBeNull();
    // 表面内无兜底关闭按钮（hasCloseButton:false）。
    expect(inner!.querySelector('[data-astryx-popover-fallback-close]')).toBeNull();
    wrapper.unmount();
  });

  it('关闭态表面不带 dialog role/aria-modal/aria-label；打开态齐备', async () => {
    const wrapper = await mountRailItem();
    const inner = surface()!;
    expect(inner.getAttribute('role')).toBeNull();
    expect(inner.getAttribute('aria-modal')).toBeNull();
    trigger().dispatchEvent(new MouseEvent('click', {bubbles: true, detail: 1}));
    await wait();
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(inner.getAttribute('role')).toBe('dialog');
    expect(inner.getAttribute('aria-modal')).toBe('true');
    expect(inner.getAttribute('aria-label')).toBe('Parent submenu');
    wrapper.unmount();
  });

  it('点击打开后自动聚焦首个内容控件；Escape 关闭并把焦点还给 trigger', async () => {
    const wrapper = await mountRailItem();
    const button = trigger();
    button.dispatchEvent(new MouseEvent('click', {bubbles: true, detail: 1}));
    await wait();
    const active = document.activeElement as HTMLElement;
    expect(active?.tagName).toBe('A');
    expect(active?.textContent).toBe('Alpha');
    surface()!.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    await wait();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button);
    wrapper.unmount();
  });

  it('打开后再次点击 trigger 关闭（clickGuardMs:0 每次点击都切换）', async () => {
    const wrapper = await mountRailItem();
    const button = trigger();
    button.dispatchEvent(new MouseEvent('click', {bubbles: true, detail: 1}));
    await wait();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    button.dispatchEvent(new MouseEvent('click', {bubbles: true, detail: 1}));
    await wait();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    wrapper.unmount();
  });

  it('内容点击隐藏浮层（官方 onClick={() => popover.hide()}）', async () => {
    const wrapper = await mountRailItem();
    const button = trigger();
    button.dispatchEvent(new MouseEvent('click', {bubbles: true, detail: 1}));
    await wait();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    document.querySelector<HTMLElement>('.astryx-side-nav__popover-surface')!.click();
    await wait();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    wrapper.unmount();
  });

  it('展开 SideNav 时子条目走嵌套子组而不是浮层', async () => {
    const wrapper = mount(SideNav, {
      slots: {
        default: () => [
          h(SideNavItem, {label: 'Parent', icon: railIcon}, {
            default: () => h(SideNavItem, {label: 'Alpha', href: '/a'}),
          }),
        ],
      },
      attachTo: document.body,
    });
    await nextTick();
    expect(document.querySelector('button[aria-haspopup="dialog"]')).toBeNull();
    expect(document.querySelector('.astryx-side-nav__popover-surface')).toBeNull();
    wrapper.unmount();
  });
});
