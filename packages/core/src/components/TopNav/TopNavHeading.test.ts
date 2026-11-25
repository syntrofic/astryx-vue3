// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file TopNavHeading.test.ts
 * @output TopNavHeading 的 SSR 分支 + 菜单 trigger 用例
 */

import {afterEach, describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import TopNavHeading from './TopNavHeading.vue';

async function ssr(props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) {
  const app = createSSRApp({render: () => h(TopNavHeading as never, props, slots)});
  return renderToString(app);
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('TopNavHeading', () => {
  it('SSR 冒烟：div.astryx-top-nav-heading + 标题文本', async () => {
    const html = await ssr({heading: 'My App'});
    expect(html).toContain('class="astryx-top-nav-heading');
    expect(html).toContain('astryx-top-nav-heading__root');
    expect(html).toContain('My App');
    expect(html).toContain('astryx-top-nav-heading__heading');
  });

  it('superheading / subheading 各自渲染 span', async () => {
    const html = await ssr({heading: 'Product', superheading: 'Suite', subheading: 'Account'});
    expect(html).toContain('astryx-top-nav-heading__superheading');
    expect(html).toContain('astryx-top-nav-heading__subheading');
    expect(html).toContain('Suite');
    expect(html).toContain('Account');
  });

  it('仅 headingHref → 整个标题是一个 <a>', async () => {
    const html = await ssr({heading: 'Home', headingHref: '/'});
    expect(html).toMatch(/<a[^>]*class="astryx-top-nav-heading[^>]*href="\/"/);
    expect(html).toContain('Home');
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
    const anchors = html.match(/<a /g) ?? [];
    expect(anchors.length).toBe(3);
    expect(html).toContain('astryx-top-nav-heading__linked-line');
  });

  it('menu（无 href）→ 整标题 trigger 带 chevron 按钮', async () => {
    const html = await ssr({heading: 'Product', menu: 'Menu'});
    expect(html).toContain('astryx-top-nav-heading__menu-trigger');
    expect(html).toContain('aria-label="Product, Open menu"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-haspopup="true"');
  });

  it('menu（有 href）→ 独立链接 + chevron trigger', async () => {
    const html = await ssr({heading: 'Product', headingHref: '/p', menu: 'Menu'});
    expect(html).toContain('astryx-top-nav-heading__heading-link');
    expect(html).toContain('aria-label="Product, Open menu"');
  });

  it('打开菜单后浮层出现 role=menu 面板', async () => {
    const wrapper = mount(TopNavHeading, {
      props: {heading: 'Product', menu: 'Menu'},
      attachTo: document.body,
    });
    await wrapper.find('button').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 30));
    expect(document.querySelector('[role="menu"]')).not.toBeNull();
    wrapper.unmount();
  });
});
