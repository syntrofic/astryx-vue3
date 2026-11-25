// Copyright (c) Meta Platforms, Inc. and affiliates.
// DropdownMenuSubMenu 测试：SSR 行结构 / aria / ArrowRight 打开 flyout /
// ArrowLeft 关闭 / 点击切换。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import DropdownMenuSubMenu from './DropdownMenuSubMenu.vue';
import DropdownMenu from './DropdownMenu.vue';
import DropdownMenuItem from './DropdownMenuItem.vue';

async function renderSSR(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({render: () => h(DropdownMenuSubMenu as Component, props)});
  return renderToString(app);
}

async function flush(): Promise<void> {
  await nextTick();
  await new Promise(resolve => setTimeout(resolve, 30));
  await nextTick();
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('DropdownMenuSubMenu (SSR)', () => {
  it('renders a menuitem row with aria-haspopup and the flyout marker', async () => {
    const html = await renderSSR({label: 'More'});
    expect(html).toContain('role="menuitem"');
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('astryx-dropdown-menu-indicator-icon');
    expect(html).toContain('<template');
  });

  it('omits aria-controls while closed and renders disabled state', async () => {
    const html = await renderSSR({label: 'More', isDisabled: true});
    expect(html).not.toContain('aria-controls');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('data-disabled="disabled"');
  });

  it('renders a Spinner instead of the chevron with hasSpinner', async () => {
    const html = await renderSSR({label: 'More', hasSpinner: true});
    expect(html).toContain('astryx-spinner');
    expect(html).not.toContain('astryx-dropdown-menu-indicator-icon');
  });
});

describe('DropdownMenuSubMenu (interaction)', () => {
  it('opens the flyout with ArrowRight and focuses its first row', async () => {
    const wrapper = mount(DropdownMenu, {
      props: {button: {label: 'Actions'}},
      slots: {
        default: () =>
          h(DropdownMenuSubMenu, {label: 'More'}, {
            default: () => h(DropdownMenuItem, {label: 'Nested'}),
          }),
      },
      attachTo: document.body,
    });
    await flush();
    document.body.querySelector<HTMLElement>('button')?.click();
    await flush();
    const row = document.body.querySelector<HTMLElement>('[role="menuitem"]');
    row?.focus();
    row?.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}));
    await flush();
    expect(document.body.querySelectorAll('[role="menu"]').length).toBe(2);
    expect(row?.getAttribute('aria-expanded')).toBe('true');
    // 子层第一行被聚焦。
    expect(document.activeElement?.textContent).toContain('Nested');

    // ArrowLeft 关闭本层并把焦点还给 trigger 行。
    const flyout = [...document.body.querySelectorAll<HTMLElement>('[role="menu"]')][1];
    flyout?.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowLeft', bubbles: true}));
    await flush();
    expect(document.body.querySelectorAll('[role="menu"]').length).toBe(1);
    wrapper.unmount();
  });

  it('toggles the flyout on row click', async () => {
    const onOpenChange = vi.fn();
    const wrapper = mount(DropdownMenu, {
      props: {button: {label: 'Actions'}},
      slots: {
        default: () =>
          h(DropdownMenuSubMenu, {label: 'More', onOpenChange}, {
            default: () => h(DropdownMenuItem, {label: 'Nested'}),
          }),
      },
      attachTo: document.body,
    });
    await flush();
    document.body.querySelector<HTMLElement>('button')?.click();
    await flush();
    const row = document.body.querySelector<HTMLElement>('[role="menuitem"]');
    row?.click();
    await flush();
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(document.body.querySelectorAll('[role="menu"]').length).toBe(2);
    wrapper.unmount();
  });
});
