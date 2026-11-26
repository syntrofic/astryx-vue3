// Copyright (c) Meta Platforms, Inc. and affiliates.
// DropdownMenuRadioGroup 测试：SSR 外壳 / role=group + aria-label / 默认关闭菜单。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import DropdownMenuRadioGroup from './DropdownMenuRadioGroup.vue';
import DropdownMenuRadioItem from './DropdownMenuRadioItem.vue';
import DropdownMenu from './DropdownMenu.vue';

async function flush(): Promise<void> {
  await nextTick();
  await new Promise(resolve => setTimeout(resolve, 20));
  await nextTick();
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('DropdownMenuRadioGroup (SSR)', () => {
  it('renders role=group with aria-label and no extra stable class', async () => {
    const app = createSSRApp({
      render: () =>
        h(DropdownMenuRadioGroup as Component, {value: 'a', label: 'Sort by'}),
    });
    const html = await renderToString(app);
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Sort by"');
    // 官方组外壳没有 astryx-* 稳定类（stylex 原子类只在打开态可见）。
    expect(html).not.toMatch(/class="astryx-(?!dropdown-menu__)/);
  });

  it('accepts a caller aria-labelledby next to label', async () => {
    const app = createSSRApp({
      render: () =>
        h(DropdownMenuRadioGroup as Component, {
          value: 'a',
          label: 'Sort by',
          'aria-labelledby': 'sort-heading',
        }),
    });
    const html = await renderToString(app);
    expect(html).toContain('aria-labelledby="sort-heading"');
  });
});

describe('DropdownMenuRadioGroup (interaction)', () => {
  it('defaults to closing the menu when a value is selected', async () => {
    const onChange = vi.fn();
    const wrapper = mount(DropdownMenu, {
      props: {button: {label: 'Sort'}},
      slots: {
        default: () =>
          h(DropdownMenuRadioGroup, {value: 'a', label: 'Sort by', onChange}, {
            default: () => h(DropdownMenuRadioItem, {value: 'b', label: 'B'}),
          }),
      },
      attachTo: document.body,
    });
    await flush();
    document.body.querySelector<HTMLElement>('button')?.click();
    await flush();
    document.body.querySelector<HTMLElement>('[role="menuitemradio"]')?.click();
    await flush();
    expect(onChange).toHaveBeenCalledWith('b');
    expect(wrapper.get('button[aria-haspopup="menu"]').attributes('aria-expanded')).toBe('false');
    wrapper.unmount();
  });
});
