// Copyright (c) Meta Platforms, Inc. and affiliates.
// DropdownMenuItem 测试：SSR 结构 / role/tabindex / 禁用 / 链接行 / 选择关闭菜单。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import DropdownMenuItem from './DropdownMenuItem.vue';
import DropdownMenu from './DropdownMenu.vue';

async function renderSSR(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({render: () => h(DropdownMenuItem as Component, props)});
  return renderToString(app);
}

async function flush(): Promise<void> {
  await nextTick();
  await new Promise(resolve => setTimeout(resolve, 20));
  await nextTick();
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('DropdownMenuItem (SSR)', () => {
  it('renders a menuitem row with the theme contract classes and data-*', async () => {
    const html = await renderSSR({label: 'Edit'});
    // 行布局由 Item 承载：主题契约类仍在根上（内部修饰类由 Item 追加）。
    expect(html).toMatch(/class="[^"]*\bastryx-item\b[^"]*\bastryx-dropdown-menu-item\b/);
    expect(html).toContain('role="menuitem"');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('data-astryx-pressable');
    expect(html).toContain('data-density="balanced"');
    expect(html).toContain('data-align="center"');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('Edit');
    // 行布局由 Item 渲染（content 槽 + label span），不再是内联复刻。
    expect(html).toContain('astryx-item__content');
    expect(html).toContain('astryx-item__label');
  });

  it('forwards xstyle to the Item row root (composition seam)', async () => {
    const html = await renderSSR({label: 'Edit', xstyle: {marginInlineStart: '4px'}});
    expect(html).toContain('style="');
    expect(html).toContain('margin-inline-start:4px');
  });

  it('renders description with an id and destructive variant data', async () => {
    const html = await renderSSR({
      label: 'Delete',
      description: 'Cannot be undone',
      variant: 'destructive',
    });
    expect(html).toContain('data-variant="destructive"');
    expect(html).toContain('Cannot be undone');
    expect(html).toMatch(/id="[^"]+"/);
  });

  it('renders disabled rows with aria-disabled and data-disabled', async () => {
    const html = await renderSSR({label: 'Archive', isDisabled: true});
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('data-disabled="disabled"');
  });

  it('renders an anchor for href rows and adds noopener to _blank', async () => {
    const html = await renderSSR({
      label: 'Docs',
      href: 'https://example.com',
      target: '_blank',
    });
    expect(html).toContain('<a ');
    expect(html).toContain('href="https://example.com"');
    // 官方 computeTargetAndRel：_blank 自动补 noopener + noreferrer。
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('draggable="false"');
    expect(html).toContain('role="menuitem"');
  });
});

describe('DropdownMenuItem (interaction)', () => {
  it('runs onClick and closes the menu when activated', async () => {
    const onClick = vi.fn();
    const wrapper = mount(DropdownMenu, {
      props: {button: {label: 'Actions'}},
      slots: {default: () => h(DropdownMenuItem, {label: 'Edit', onClick})},
      attachTo: document.body,
    });
    await flush();
    document.body.querySelector<HTMLElement>('button')?.click();
    await flush();
    const row = document.body.querySelector<HTMLElement>('[role="menuitem"]');
    row?.click();
    await flush();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(wrapper.get('button[aria-haspopup="menu"]').attributes('aria-expanded')).toBe('false');
    wrapper.unmount();
  });

  it('does not call onClick for disabled rows and does not close the menu', async () => {
    const onClick = vi.fn();
    const wrapper = mount(DropdownMenu, {
      props: {button: {label: 'Actions'}},
      slots: {default: () => h(DropdownMenuItem, {label: 'Edit', isDisabled: true, onClick})},
      attachTo: document.body,
    });
    await flush();
    document.body.querySelector<HTMLElement>('button')?.click();
    await flush();
    const row = document.body.querySelector<HTMLElement>('[role="menuitem"]');
    row?.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
    await flush();
    expect(onClick).not.toHaveBeenCalled();
    expect(wrapper.get('button[aria-haspopup="menu"]').attributes('aria-expanded')).toBe('true');
    wrapper.unmount();
  });

  it('keeps the menu open when hasCloseOnSelect is false', async () => {
    const onClick = vi.fn();
    const wrapper = mount(DropdownMenu, {
      props: {button: {label: 'Actions'}},
      slots: {
        default: () =>
          h(DropdownMenuItem, {label: 'Copy', onClick, hasCloseOnSelect: false}),
      },
      attachTo: document.body,
    });
    await flush();
    document.body.querySelector<HTMLElement>('button')?.click();
    await flush();
    document.body.querySelector<HTMLElement>('[role="menuitem"]')?.click();
    await flush();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(wrapper.get('button[aria-haspopup="menu"]').attributes('aria-expanded')).toBe('true');
    wrapper.unmount();
  });

  it('exposes the row as a component root with the menu-size derived data-size', async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            DropdownMenu,
            {button: {label: 'Actions', size: 'sm'}},
            {default: () => h(DropdownMenuItem, {label: 'Edit'})},
          );
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await flush();
    document.body.querySelector<HTMLElement>('button')?.click();
    await flush();
    expect(
      document.body.querySelector<HTMLElement>('[role="menuitem"]')?.getAttribute('data-size'),
    ).toBe('sm');
    wrapper.unmount();
  });
});
