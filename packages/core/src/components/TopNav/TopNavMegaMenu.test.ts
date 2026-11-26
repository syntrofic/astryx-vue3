// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file TopNavMegaMenu.test.ts
 * @output TopNavMegaMenu 的 SSR + 打开面板 + slot 用例
 */

import {afterEach, describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h, nextTick} from 'vue';
import {renderToString} from '@vue/server-renderer';
import TopNavMegaMenu from './TopNavMegaMenu.vue';

async function ssr(props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) {
  const app = createSSRApp({render: () => h(TopNavMegaMenu as never, props, slots)});
  return renderToString(app);
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('TopNavMegaMenu', () => {
  it('SSR 冒烟：button.astryx-top-nav-mega-menu', async () => {
    const html = await ssr({label: 'Products'});
    expect(html).toContain('class="astryx-top-nav-mega-menu');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-haspopup="true"');
  });

  it('打开后渲染 role=group 面板 + items/featured 内容', async () => {
    const wrapper = mount(TopNavMegaMenu, {
      props: {label: 'Products'},
      slots: {items: () => h('a', {href: '/a'}, 'Analytics'), featured: () => h('span', {}, 'Promo')},
      attachTo: document.body,
    });
    await wrapper.find('button').trigger('click', {detail: 1});
    await nextTick();
    const panel = document.querySelector('[role="group"]');
    expect(panel).not.toBeNull();
    expect(panel?.textContent).toContain('Analytics');
    expect(panel?.textContent).toContain('Promo');
    wrapper.unmount();
  });

  it('onOpenChange 回调在开/关时触发', async () => {
    const events: boolean[] = [];
    const wrapper = mount(TopNavMegaMenu, {
      props: {label: 'Products', onOpenChange: (open: boolean) => events.push(open)},
      attachTo: document.body,
    });
    await wrapper.find('button').trigger('click', {detail: 1});
    await nextTick();
    expect(events).toEqual([true]);
    await wrapper.find('button').trigger('click', {detail: 1});
    expect(events).toEqual([true, false]);
    wrapper.unmount();
  });
});
