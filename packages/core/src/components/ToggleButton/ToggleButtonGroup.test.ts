// Copyright (c) Meta Platforms, Inc. and affiliates.
// ToggleButtonGroup 测试：role=group / aria-label / single & multiple 选择 /
// change 与 update:value 事件 / 尺寸与禁用传播。

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import ToggleButtonGroup from './ToggleButtonGroup.vue';
import ToggleButton from './ToggleButton.vue';

async function render(
  props: Record<string, unknown> = {},
  slots: Record<string, () => unknown> = {},
): Promise<string> {
  const app = createSSRApp({
    render: () => h(ToggleButtonGroup as Component, props, slots),
  });
  return renderToString(app);
}

function mountGroup(props: Record<string, unknown>) {
  return mount(ToggleButtonGroup as Component, {
    props,
    slots: {
      default: () => [
        h(ToggleButton as Component, {label: 'List', value: 'list'}),
        h(ToggleButton as Component, {label: 'Grid', value: 'grid'}),
      ],
    },
  });
}

describe('ToggleButtonGroup', () => {
  it('SSR renders role=group with aria-label and stable class', async () => {
    const html = await render(
      {label: 'View mode', type: 'single', value: null},
      {default: () => 'content'},
    );
    expect(html).toContain('class="astryx-toggle-button-group');
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="View mode"');
  });

  it('vertical orientation adds the modifier class', async () => {
    const html = await render(
      {label: 'View', type: 'single', value: null, orientation: 'vertical'},
      {default: () => 'content'},
    );
    expect(html).toContain('astryx-toggle-button-group--vertical');
  });

  it('single: clicking the active value deselects to null', async () => {
    const onChange = vi.fn();
    const wrapper = mountGroup({label: 'View', type: 'single', value: 'grid', onChange});
    const buttons = wrapper.findAll('button');
    await buttons[1]?.trigger('click');
    expect(onChange).toHaveBeenCalledWith(null);
    expect(wrapper.emitted('change')?.[0]?.[0]).toBeNull();
    expect(wrapper.emitted('update:value')?.[0]?.[0]).toBeNull();
  });

  it('single: clicking another value selects it', async () => {
    const onChange = vi.fn();
    const wrapper = mountGroup({label: 'View', type: 'single', value: 'grid', onChange});
    await wrapper.findAll('button')[0]?.trigger('click');
    expect(onChange).toHaveBeenCalledWith('list');
  });

  it('multiple: toggles values in and out', async () => {
    const onChange = vi.fn();
    const wrapper = mountGroup({
      label: 'View',
      type: 'multiple',
      value: ['grid'],
      onChange,
    });
    const buttons = wrapper.findAll('button');
    // 未选中的 list → 加入
    await buttons[0]?.trigger('click');
    expect(onChange).toHaveBeenLastCalledWith(['grid', 'list']);
    wrapper.unmount();

    // 已选中的 grid → 移除
    const onChange2 = vi.fn();
    const wrapper2 = mountGroup({
      label: 'View',
      type: 'multiple',
      value: ['grid', 'list'],
      onChange: onChange2,
    });
    await wrapper2.findAll('button')[1]?.trigger('click');
    expect(onChange2).toHaveBeenLastCalledWith(['list']);
    wrapper2.unmount();
  });

  it('passes group size to members without their own size', async () => {
    const html = await render(
      {label: 'View', type: 'single', value: null, size: 'lg'},
      {default: () => h(ToggleButton as Component, {label: 'List', value: 'list'})},
    );
    expect(html).toContain('data-size="lg"');
  });

  it('disabled group disables every member', async () => {
    const onChange = vi.fn();
    const wrapper = mountGroup({
      label: 'View',
      type: 'single',
      value: 'grid',
      isDisabled: true,
      onChange,
    });
    const buttons = wrapper.findAll('button');
    expect(buttons[0]?.attributes('aria-disabled')).toBe('true');
    await buttons[0]?.trigger('click');
    expect(onChange).not.toHaveBeenCalled();
  });
});
