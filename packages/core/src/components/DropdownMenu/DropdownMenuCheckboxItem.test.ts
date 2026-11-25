// Copyright (c) Meta Platforms, Inc. and affiliates.
// DropdownMenuCheckboxItem 测试：SSR 结构 / role / aria-checked / 指示器 / 切换。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import DropdownMenuCheckboxItem from './DropdownMenuCheckboxItem.vue';
import DropdownMenu from './DropdownMenu.vue';

async function renderSSR(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({render: () => h(DropdownMenuCheckboxItem as Component, props)});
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

describe('DropdownMenuCheckboxItem (SSR)', () => {
  it('renders menuitemcheckbox with aria-checked and the decorative indicator', async () => {
    const html = await renderSSR({label: 'Show archived', value: true});
    expect(html).toContain('role="menuitemcheckbox"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('class="astryx-checkbox-indicator');
    expect(html).toContain('data-checked="checked"');
    expect(html).toContain('aria-hidden="true"');
  });

  it('renders the unchecked state and disabled attributes', async () => {
    const html = await renderSSR({
      label: 'Show archived',
      value: false,
      isDisabled: true,
    });
    expect(html).toContain('aria-checked="false"');
    expect(html).not.toContain('data-checked="checked"');
    expect(html).toContain('data-disabled="disabled"');
  });
});

describe('DropdownMenuCheckboxItem (interaction)', () => {
  it('toggles through onChange and keeps the menu open by default', async () => {
    const onChange = vi.fn();
    const wrapper = mount(DropdownMenu, {
      props: {button: {label: 'View'}},
      slots: {
        default: () =>
          h(DropdownMenuCheckboxItem, {label: 'Show archived', value: false, onChange}),
      },
      attachTo: document.body,
    });
    await flush();
    document.body.querySelector<HTMLElement>('button')?.click();
    await flush();
    document.body.querySelector<HTMLElement>('[role="menuitemcheckbox"]')?.click();
    await flush();
    expect(onChange).toHaveBeenCalledWith(true);
    expect(document.body.querySelector('[role="menu"]')).not.toBeNull();
    wrapper.unmount();
  });
});
