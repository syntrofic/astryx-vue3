// Copyright (c) Meta Platforms, Inc. and affiliates.
// IconButton 测试：薄包装语义（isIconOnly 固定、aria-label、透传）。

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import IconButton from './IconButton.vue';

async function render(
  props: Record<string, unknown> = {},
  slots: Record<string, () => unknown> = {},
): Promise<string> {
  const app = createSSRApp({
    render: () => h(IconButton as Component, props, slots),
  });
  return renderToString(app);
}

describe('IconButton', () => {
  it('SSR renders Button in icon-only mode with aria-label', async () => {
    const html = await render({label: 'Settings', icon: 'G'});
    expect(html).toContain('class="astryx-button');
    expect(html).toContain('astryx-button--icon-only');
    expect(html).toContain('aria-label="Settings"');
    expect(html).toContain('astryx-button__icon');
    // icon-only 不渲染 label span
    expect(html).not.toContain('astryx-button__label');
  });

  it('forwards variant / size / elevation / type', async () => {
    const html = await render({
      label: 'x',
      icon: 'G',
      variant: 'primary',
      size: 'sm',
      elevation: 'low',
      type: 'submit',
    });
    expect(html).toContain('data-variant="primary"');
    expect(html).toContain('data-size="sm"');
    expect(html).toContain('data-elevation="low"');
    expect(html).toContain('type="submit"');
  });

  it('supports the icon slot (prior to the icon prop)', async () => {
    const html = await render(
      {label: 'x', icon: 'prop'},
      {icon: () => h('b', null, 'slot')},
    );
    expect(html).toContain('<b>slot</b>');
    expect(html).not.toContain('>prop<');
  });

  it('forwards click handlers', async () => {
    const onClick = vi.fn();
    const wrapper = mount(IconButton as Component, {
      props: {label: 'x', icon: 'G', onClick},
    });
    await wrapper.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('disabled blocks clicks and sets aria-disabled', async () => {
    const onClick = vi.fn();
    const wrapper = mount(IconButton as Component, {
      props: {label: 'x', icon: 'G', isDisabled: true, onClick},
    });
    await wrapper.trigger('click');
    expect(onClick).not.toHaveBeenCalled();
    expect(wrapper.attributes('aria-disabled')).toBe('true');
  });

  it('loading renders the busy spinner state', async () => {
    const html = await render({label: 'x', icon: 'G', isLoading: true});
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('role="progressbar"');
  });

  it('forwards the tooltip SSR injection from Button (resolved describedby + sentinel)', async () => {
    const html = await render({label: 'Settings', icon: 'G', tooltip: 'Open settings'});
    // icon-only 的可访问名 = label，tooltip 不同 → 输出可解析的 aria-describedby + 惰性哨兵
    const id = html.match(/aria-describedby="([^"]+-description)"/)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain(`id="${id}"`);
    expect(html).toContain('>Open settings</span>');
    expect(html).toContain('<template></template>');
  });

  it('keeps the sentinel but omits aria-describedby when tooltip equals the name', async () => {
    const html = await render({label: 'Settings', icon: 'G', tooltip: 'Settings'});
    expect(html).not.toContain('aria-describedby');
    expect(html).toContain('<template></template>');
  });
});
