// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file TopNavMenu.test.ts
 * @output TopNavMenu 的 SSR + 打开/关闭 + 方向键用例
 */

import {afterEach, describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h, nextTick} from 'vue';
import {renderToString} from '@vue/server-renderer';
import TopNavMenu from './TopNavMenu.vue';

async function ssr(props: Record<string, unknown> = {}) {
  const app = createSSRApp({render: () => h(TopNavMenu as never, props)});
  return renderToString(app);
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('TopNavMenu', () => {
  it('SSR 冒烟：button.astryx-top-nav-menu + chevron', async () => {
    const html = await ssr({label: 'Products', items: []});
    expect(html).toContain('class="astryx-top-nav-menu');
    expect(html).toContain('type="button"');
    expect(html).toContain('Products');
    expect(html).toContain('aria-haspopup="true"');
    expect(html).toContain('aria-expanded="false"');
  });

  it('点击 trigger 打开 role=menu 面板并渲染条目', async () => {
    const wrapper = mount(TopNavMenu, {
      props: {
        label: 'Products',
        items: [
          {title: 'Docs', href: '/docs'},
          {title: 'Blog', description: 'News'},
        ],
      },
      attachTo: document.body,
    });
    await wrapper.find('button').trigger('click');
    await nextTick();
    const menu = document.querySelector('[role="menu"]');
    expect(menu).not.toBeNull();
    expect(menu?.textContent).toContain('Docs');
    expect(menu?.textContent).toContain('News');
    expect(document.querySelector('a[href="/docs"][role="menuitem"]')).not.toBeNull();
    wrapper.unmount();
  });

  it('菜单条目 onClick 后按选中语义关闭（键盘 click detail=0）', async () => {
    let picked = 0;
    const wrapper = mount(TopNavMenu, {
      props: {
        label: 'Products',
        items: [{title: 'Act', onClick: () => (picked += 1)}],
      },
      attachTo: document.body,
    });
    await wrapper.find('button').trigger('click');
    await nextTick();
    const item = document.querySelector<HTMLElement>('[role="menuitem"]');
    expect(item).not.toBeNull();
    item?.click();
    await nextTick();
    expect(picked).toBe(1);
    expect(document.querySelector('[role="menu"]')).toBeNull();
    wrapper.unmount();
  });

  it('方向键在菜单条目之间移动焦点', async () => {
    const wrapper = mount(TopNavMenu, {
      props: {label: 'M', items: [{title: 'A'}, {title: 'B'}, {title: 'C'}]},
      attachTo: document.body,
    });
    await wrapper.find('button').trigger('click');
    await nextTick();
    const items = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]'));
    items[0]?.focus();
    items[0]?.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown', bubbles: true}));
    expect(document.activeElement).toBe(items[1]);
    items[1]?.dispatchEvent(new KeyboardEvent('keydown', {key: 'End', bubbles: true}));
    expect(document.activeElement).toBe(items[2]);
    wrapper.unmount();
  });

  it('面板入场动画接共享 motion 层：层根元素由 animator 接管（CSS 播放关闭）', async () => {
    const wrapper = mount(TopNavMenu, {
      props: {label: 'Products', items: [{title: 'Docs', href: '/docs'}]},
      attachTo: document.body,
    });
    await wrapper.find('button').trigger('click');
    await nextTick();
    const layer = document.querySelector<HTMLElement>('.astryx-layer__root');
    expect(layer).not.toBeNull();
    // topNavPanelMotion.prepareTopNavPanel：关掉 Layer 的入场 keyframes 与 CSS transition。
    expect(layer?.style.animationName).toBe('none');
    expect(layer?.style.transitionProperty).toBe('none');
    wrapper.unmount();
  });
});
