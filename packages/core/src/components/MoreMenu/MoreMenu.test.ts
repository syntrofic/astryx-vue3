// Copyright (c) Meta Platforms, Inc. and affiliates.
// MoreMenu 测试：SSR 图标按钮默认值 / label / 变体 / 打开菜单。

import {afterEach, describe, expect, it} from 'vitest';
import {createSSRApp, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import MoreMenu from './MoreMenu.vue';
import type {DropdownMenuOption} from '../DropdownMenu';

const items: DropdownMenuOption[] = [
  {label: 'Edit'},
  {label: 'Duplicate'},
  {type: 'divider'},
  {label: 'Delete', variant: 'destructive'},
];

async function renderSSR(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({render: () => h(MoreMenu as Component, props)});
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

describe('MoreMenu (SSR)', () => {
  it('renders a ghost icon-only trigger with aria-label and menu ARIA', async () => {
    const html = await renderSSR({items});
    expect(html).toContain('data-variant="ghost"');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('aria-label="More options"');
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('data-astryx-edge-comp');
    // 默认三点图标（官方 useIcon 解析成裸 svg）。
    expect(html).toContain('<svg');
    expect(html).not.toContain('astryx-dropdown-menu-item');
  });

  it('reflects size, variant and label props', async () => {
    const html = await renderSSR({
      items,
      size: 'sm',
      variant: 'secondary',
      label: 'Row actions',
    });
    expect(html).toContain('data-size="sm"');
    expect(html).toContain('data-variant="secondary"');
    expect(html).toContain('aria-label="Row actions"');
  });

  it('renders a disabled trigger', async () => {
    const html = await renderSSR({items, isDisabled: true});
    expect(html).toContain('aria-disabled="true"');
  });
});

describe('MoreMenu (interaction)', () => {
  it('opens the menu and renders the data items', async () => {
    const wrapper = mount(MoreMenu, {props: {items}, attachTo: document.body});
    await flush();
    document.body.querySelector<HTMLElement>('button')?.click();
    await flush();
    const menu = document.body.querySelector<HTMLElement>('[role="menu"]');
    expect(menu).not.toBeNull();
    expect(menu?.querySelectorAll('[role="menuitem"]').length).toBe(3);
    wrapper.unmount();
  });
});
