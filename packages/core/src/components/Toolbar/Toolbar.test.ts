// Copyright (c) Meta Platforms, Inc. and affiliates.
// Toolbar 测试：SSR 结构 / 2-lane / 3-lane / gap / orientation / 键盘导航。

import {describe, expect, it} from 'vitest';
import {createSSRApp, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import Toolbar from './Toolbar.vue';

async function render(
  props: Record<string, unknown> = {},
  slots: Record<string, () => unknown> = {},
): Promise<string> {
  const app = createSSRApp({render: () => h(Toolbar as Component, props, slots)});
  return renderToString(app);
}

describe('Toolbar', () => {
  it('SSR 渲染 Section 内的 role=toolbar + data-size + aria-label/orientation', async () => {
    const html = await render({label: 'Actions'});
    expect(html).toContain('astryx-section');
    expect(html).toContain('astryx-toolbar');
    expect(html).toContain('role="toolbar"');
    expect(html).toContain('aria-label="Actions"');
    expect(html).toContain('aria-orientation="horizontal"');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('<template>');
  });

  it('2-lane：start/end lane 与 gap 内联变量', async () => {
    const html = await render(
      {label: 'Actions'},
      {start: () => h('button', 'Cut'), end: () => h('button', 'Settings')},
    );
    expect(html).toContain('astryx-toolbar__start');
    expect(html).toContain('astryx-toolbar__end');
    expect(html).toContain('astryx-toolbar__end--two-lane');
    expect(html).toContain('--astryx-toolbar-gap');
  });

  it('3-lane：center lane 存在且左右为 side lane', async () => {
    const html = await render(
      {label: 'Actions'},
      {
        start: () => h('button', 'Cut'),
        center: () => h('span', 'Mid'),
        end: () => h('button', 'Settings'),
      },
    );
    expect(html).toContain('astryx-toolbar__center');
    expect(html).toContain('astryx-toolbar__side');
    expect(html).toContain('astryx-toolbar__start');
  });

  it('start-only / end-only 修饰类', async () => {
    const startOnly = await render({label: 'A'}, {start: () => h('button', 'Cut')});
    expect(startOnly).toContain('astryx-toolbar__start--only');
    const endOnly = await render({label: 'A'}, {end: () => h('button', 'Settings')});
    expect(endOnly).toContain('astryx-toolbar__end--only');
  });

  it('orientation=vertical + 底部分隔线时输出 tab indicator 变量', async () => {
    const html = await render(
      {label: 'A', orientation: 'vertical', dividers: ['bottom']},
      {start: () => h('button', 'Cut')},
    );
    expect(html).toContain('astryx-toolbar--vertical');
    expect(html).toContain('aria-orientation="vertical"');
    expect(html).toContain('--astryx-toolbar-tab-indicator-bottom');
  });

  it('size 反射 data-size，gap 用对应 spacing token', async () => {
    const sm = await render({label: 'A', size: 'sm', gap: 2}, {start: () => h('button', 'Cut')});
    expect(sm).toContain('data-size="sm"');
    expect(sm).toContain('var(--spacing-2)');
  });

  it('方向键在工具栏内移动焦点（roving tabindex）', async () => {
    const wrapper = mount(Toolbar as Component, {
      props: {label: 'Actions'},
      slots: {
        start: () => h('button', {id: 'a'}, 'A'),
        end: () => h('button', {id: 'b'}, 'B'),
      },
      attachTo: document.body,
    });
    await nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    const a = wrapper.find('#a').element as HTMLElement;
    const b = wrapper.find('#b').element as HTMLElement;
    a.focus();
    await wrapper.find('[role="toolbar"]').trigger('keydown', {key: 'ArrowRight'});
    expect(document.activeElement).toBe(b);
    await wrapper.find('[role="toolbar"]').trigger('keydown', {key: 'ArrowLeft'});
    expect(document.activeElement).toBe(a);
  });
});
