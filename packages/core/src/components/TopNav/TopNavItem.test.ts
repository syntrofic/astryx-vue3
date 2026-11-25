// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file TopNavItem.test.ts
 * @output TopNavItem 的 SSR + 禁用/选中/icon-only/action 用例
 */

import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import TopNavItem from './TopNavItem.vue';

async function ssr(props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) {
  const app = createSSRApp({render: () => h(TopNavItem as never, props, slots)});
  return renderToString(app);
}

describe('TopNavItem', () => {
  it('SSR 冒烟：a.astryx-top-nav-item + 默认尺寸', async () => {
    const html = await ssr({label: 'Home'});
    expect(html).toContain('class="astryx-top-nav-item');
    expect(html).toContain('astryx-top-nav-item__base');
    expect(html).toContain('Home');
  });

  it('href 透传；选中 → aria-current=page + data-selected', async () => {
    const html = await ssr({label: 'Home', href: '/home'});
    expect(html).toContain('href="/home"');
    const selected = await ssr({label: 'Home', href: '/', isSelected: true});
    expect(selected).toContain('aria-current="page"');
    expect(selected).toContain('data-selected="selected"');
  });

  it('禁用链接：无 href、role=link、aria-disabled、tabindex=0', async () => {
    const html = await ssr({label: 'Home', href: '/home', isDisabled: true});
    expect(html).not.toContain('href="/home"');
    expect(html).toContain('role="link"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('tabindex="0"');
  });

  it('isIconOnly：aria-label=label 且不渲染可见文本', async () => {
    const html = await ssr({label: 'Settings', isIconOnly: true});
    expect(html).toContain('aria-label="Settings"');
    expect(html).not.toContain('>Settings<');
  });

  it('action（无 href 有 onClick）：role=button + tabindex=0 + 键盘激活', async () => {
    let clicked = 0;
    const wrapper = mount(TopNavItem, {
      props: {label: 'Act', onClick: () => (clicked += 1)},
      attachTo: document.body,
    });
    const el = wrapper.element as HTMLElement;
    expect(el.getAttribute('role')).toBe('button');
    expect(el.getAttribute('tabindex')).toBe('0');
    await wrapper.trigger('keydown', {key: 'Enter'});
    expect(clicked).toBe(1);
    await wrapper.trigger('keydown', {key: ' '});
    await wrapper.trigger('keyup', {key: ' '});
    expect(clicked).toBe(2);
    wrapper.unmount();
  });

  it('禁用 action：aria-disabled 且点击被阻止', async () => {
    let clicked = 0;
    const wrapper = mount(TopNavItem, {
      props: {label: 'Act', isDisabled: true, onClick: () => (clicked += 1)},
      attachTo: document.body,
    });
    const el = wrapper.element as HTMLElement;
    expect(el.getAttribute('aria-disabled')).toBe('true');
    el.click();
    expect(clicked).toBe(0);
    wrapper.unmount();
  });

  it('children 覆盖 label 文本', async () => {
    const html = await ssr({label: 'Home'}, {default: () => 'Custom'});
    expect(html).toContain('Custom');
    expect(html).not.toContain('>Home<');
  });
});
