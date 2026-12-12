// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file SideNavHeading.test.ts
 * @output SideNavHeading 的 SSR 分支 + 折叠模式 + 菜单 trigger 用例
 */

import {afterEach, describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h, nextTick} from 'vue';
import {renderToString} from '@vue/server-renderer';
import SideNav from './SideNav.vue';
import SideNavHeading from './SideNavHeading.vue';

async function ssr(props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) {
  const app = createSSRApp({render: () => h(SideNavHeading as never, props, slots)});
  return renderToString(app);
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('SideNavHeading', () => {
  it('SSR 冒烟：div.astryx-side-nav-heading + 标题文本', async () => {
    const html = await ssr({heading: 'My App'});
    expect(html).toContain('class="astryx-side-nav-heading');
    expect(html).toContain('astryx-side-nav-heading__root');
    expect(html).toContain('My App');
    expect(html).toContain('astryx-side-nav-heading__heading');
  });

  it('superheading / subheading 各自渲染', async () => {
    const html = await ssr({heading: 'Product', superheading: 'Suite', subheading: 'Account'});
    expect(html).toContain('astryx-side-nav-heading__superheading');
    expect(html).toContain('astryx-side-nav-heading__subheading');
    expect(html).toContain('Suite');
    expect(html).toContain('Account');
  });

  it('仅 headingHref → 整个标题是一个 <a>', async () => {
    const html = await ssr({heading: 'Home', headingHref: '/'});
    expect(html).toMatch(/<a[^>]*class="astryx-side-nav-heading[^>]*href="\/"/);
  });

  it('独立链接：heading/super/sub 各渲染一个 <a>', async () => {
    const html = await ssr({
      heading: 'Product',
      headingHref: '/p',
      superheading: 'Suite',
      superheadingHref: '/s',
      subheading: 'Account',
      subheadingHref: '/a',
    });
    expect((html.match(/<a /g) ?? []).length).toBe(3);
  });

  it('整标题链接 + endContent：endContent 在链接之外（不在 <a> 内）', async () => {
    const html = await ssr({heading: 'Home', headingHref: '/', headerEndContent: 'End'});
    const linkEnd = html.indexOf('</a>');
    expect(linkEnd).toBeGreaterThan(-1);
    expect(html.indexOf('End')).toBeGreaterThan(linkEnd);
    expect(html).toContain('astryx-side-nav-heading__link-beside-end-content');
  });

  it('menu（无 href）→ 整标题 trigger + chevron 按钮 aria-label', async () => {
    const html = await ssr({heading: 'App', menu: 'Menu'});
    expect(html).toContain('astryx-side-nav-heading__menu-trigger');
    expect(html).toContain('aria-label="App, Open menu"');
    expect(html).toContain('aria-expanded="false"');
  });

  it('menu（有 href）→ 链接独立 + chevron trigger', async () => {
    const html = await ssr({heading: 'App', headingHref: '/', menu: 'Menu'});
    expect(html).toContain('astryx-side-nav-heading__heading-link');
    expect(html).toContain('aria-label="App, Open menu"');
  });

  it('keeps links in the heading and repeats their text without nested links in the menu button', async () => {
    const wrapper = mount(SideNavHeading, {
      props: {
        heading: 'App', headingHref: '/app', menu: 'Menu',
        superheading: 'Suite', superheadingHref: '/suite',
        subheading: 'Account', subheadingHref: '/account',
      },
      attachTo: document.body,
    });
    try {
      expect(wrapper.findAll('a').map(link => link.text())).toEqual(['Suite', 'App', 'Account']);
      await wrapper.get('button').trigger('click');
      await nextTick();
      const button = document.querySelector('button.astryx-side-nav-heading__popover-heading')!;
      expect(button.closest('.astryx-layer__root')?.classList.contains('astryx-side-nav-heading__popover-overlap')).toBe(true);
      expect(button.querySelector('a')).toBeNull();
      expect(button.querySelector('.astryx-side-nav-heading__heading-link')?.textContent).toBe('App');
      const support = Array.from(button.querySelectorAll('.astryx-side-nav-heading__link-line-label'));
      expect(support.map(line => line.textContent)).toEqual(['Suite', 'Account']);
    } finally {
      wrapper.unmount();
    }
  });

  it('打开菜单后浮层出现 role=menu 面板', async () => {
    const wrapper = mount(SideNavHeading, {
      props: {heading: 'App', menu: 'Menu'},
      attachTo: document.body,
    });
    await wrapper.find('button').trigger('click');
    await nextTick();
    const menu = document.querySelector('[role="menu"]');
    expect(menu).not.toBeNull();
    expect(menu?.closest('.astryx-layer__root')?.classList.contains('astryx-side-nav-heading__popover-overlap')).toBe(true);
    wrapper.unmount();
  });

  it('opens the collapsed icon menu below its anchor without the expanded overlap', async () => {
    const wrapper = mount(SideNav, {
      props: {collapsible: {defaultIsCollapsed: true}},
      slots: {header: () => h(SideNavHeading, {heading: 'App', menu: 'Menu', icon: h('span', 'A')})},
      attachTo: document.body,
    });
    try {
      await wrapper.get('button[aria-haspopup="true"]').trigger('click');
      await nextTick();
      const layer = document.querySelector('[role="menu"]')?.closest('.astryx-layer__root');
      expect(layer?.classList.contains('astryx-side-nav-heading__popover')).toBe(true);
      expect(layer?.classList.contains('astryx-side-nav-heading__popover-overlap')).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });

  it('折叠模式：有 icon 时只渲染 icon（aria-label=heading）', async () => {
    const wrapper = mount(SideNav, {
      props: {collapsible: {defaultIsCollapsed: true}},
      slots: {
        header: () => h(SideNavHeading, {heading: 'My App', headingHref: '/', icon: h('img', {src: '/logo.png'})}),
      },
      attachTo: document.body,
    });
    await nextTick();
    const link = document.querySelector<HTMLElement>('a[aria-label="My App"]');
    expect(link).not.toBeNull();
    expect(link?.querySelector('img')).not.toBeNull();
    // 折叠态不渲染标题文本
    expect(document.querySelector('.astryx-side-nav-heading__heading')).toBeNull();
    wrapper.unmount();
  });

  it('折叠模式：无 icon 时不渲染标题', async () => {
    const wrapper = mount(SideNav, {
      props: {collapsible: {defaultIsCollapsed: true}},
      slots: {header: () => h(SideNavHeading, {heading: 'My App', headingHref: '/'})},
      attachTo: document.body,
    });
    await nextTick();
    expect(document.querySelector('.astryx-side-nav-heading__root')).toBeNull();
    expect(document.querySelector('a[aria-label="My App"]')).toBeNull();
    wrapper.unmount();
  });
});
