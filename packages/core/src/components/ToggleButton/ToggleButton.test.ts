// Copyright (c) Meta Platforms, Inc. and affiliates.
// ToggleButton 测试：aria-pressed / data 反射 / 受控切换 / pressedChangeAction /
// 图标切换 / 组内由 group 控制。

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {flushPromises, mount} from '@vue/test-utils';
import ToggleButton from './ToggleButton.vue';
import ToggleButtonGroup from './ToggleButtonGroup.vue';

async function render(
  props: Record<string, unknown> = {},
  slots: Record<string, () => unknown> = {},
): Promise<string> {
  const app = createSSRApp({
    render: () => h(ToggleButton as Component, props, slots),
  });
  return renderToString(app);
}

describe('ToggleButton', () => {
  it('SSR renders Button + toggle classes and pressed data attributes', async () => {
    const html = await render({label: 'Bold'});
    expect(html).toContain('astryx-button');
    expect(html).toContain('astryx-toggle-button');
    expect(html).toContain('data-variant="ghost"');
    expect(html).toContain('data-is-pressed="false"');
    expect(html).toContain('data-elevation="none"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('aria-label="Bold"');
    // ghost → edge compensation marker
    expect(html).toContain('data-astryx-edge-comp');
  });

  it('isPressed reflects data-is-pressed / aria-pressed', async () => {
    const html = await render({label: 'Bold', isPressed: true});
    expect(html).toContain('data-is-pressed="true"');
    expect(html).toContain('aria-pressed="true"');
  });

  it('renders the width-reservation label wrapper (font-weight shift without layout jump)', async () => {
    const html = await render({label: 'Bold'});
    expect(html).toContain('astryx-toggle-button__label');
    expect(html).toContain('astryx-toggle-button__width-reservation');
    expect(html).toContain('aria-hidden="true"');
  });

  it('isIconOnly omits the label but keeps aria-label', async () => {
    const html = await render({label: 'Bold', isIconOnly: true, icon: 'B'});
    expect(html).toContain('astryx-button--icon-only');
    expect(html).toContain('aria-label="Bold"');
    expect(html).not.toContain('astryx-toggle-button__label');
  });

  it('loading keeps focusability (isInterruptible: no aria-disabled)', async () => {
    const html = await render({label: 'Bold', isLoading: true});
    expect(html).toContain('aria-busy="true"');
    expect(html).not.toContain('aria-disabled');
  });

  it('click emits pressedChange and calls onPressedChange', async () => {
    const onPressedChange = vi.fn();
    const wrapper = mount(ToggleButton as Component, {
      props: {label: 'Bold', onPressedChange},
    });
    await wrapper.trigger('click');
    expect(onPressedChange).toHaveBeenCalledTimes(1);
    expect(onPressedChange.mock.calls[0]?.[0]).toBe(true);
    expect(wrapper.emitted('pressedChange')?.[0]?.[0]).toBe(true);
  });

  it('pressedChangeAction runs through clickAction and toggles optimistically', async () => {
    let resolveAction: () => void = () => {};
    const pressedChangeAction = vi.fn(
      () =>
        new Promise<void>(resolve => {
          resolveAction = resolve;
        }),
    );
    const wrapper = mount(ToggleButton as Component, {
      props: {label: 'Bold', pressedChangeAction},
    });
    expect(wrapper.attributes('data-is-pressed')).toBe('false');
    await wrapper.trigger('click');
    await nextTick();
    expect(pressedChangeAction).toHaveBeenCalledWith(true);
    // 乐观更新 + pending（aria-busy；isInterruptible 不写 aria-disabled）
    expect(wrapper.attributes('data-is-pressed')).toBe('true');
    expect(wrapper.attributes('aria-busy')).toBe('true');
    resolveAction();
    await flushPromises();
    await nextTick();
    expect(wrapper.attributes('aria-busy')).toBeUndefined();
  });

  it('caller onClick runs before the toggle and preventDefault cancels it', async () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const onPressedChange = vi.fn();
    const wrapper = mount(ToggleButton as Component, {
      props: {label: 'Bold', onClick, onPressedChange},
    });
    await wrapper.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onPressedChange).not.toHaveBeenCalled();
  });

  it('pressedIcon replaces icon while pressed', async () => {
    const html = await render({label: 'Star', icon: '☆', pressedIcon: '★', isPressed: true});
    expect(html).toContain('★');
    expect(html).not.toContain('☆');
    const htmlUnpressed = await render({label: 'Star', icon: '☆', pressedIcon: '★'});
    expect(htmlUnpressed).toContain('☆');
  });

  it('inside a group the group controls selection and data-grouped is set', async () => {
    const onChange = vi.fn();
    const wrapper = mount(ToggleButtonGroup as Component, {
      props: {label: 'View', type: 'single', value: 'grid', onChange},
      slots: {
        default: () => [
          h(ToggleButton as Component, {label: 'List', value: 'list'}),
          h(ToggleButton as Component, {label: 'Grid', value: 'grid'}),
        ],
      },
    });
    const buttons = wrapper.findAll('button');
    expect(buttons[0]?.attributes('data-grouped')).toBe('grouped');
    expect(buttons[0]?.attributes('aria-pressed')).toBe('false');
    expect(buttons[1]?.attributes('aria-pressed')).toBe('true');
    // 组内点击走 group.toggle，不触发成员自身的 onPressedChange 路径
    await buttons[0]?.trigger('click');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('list');
  });

  it('a disabled group disables its members', async () => {
    const wrapper = mount(ToggleButtonGroup as Component, {
      props: {label: 'View', type: 'single', value: 'grid', isDisabled: true},
      slots: {
        default: () => h(ToggleButton as Component, {label: 'Grid', value: 'grid'}),
      },
    });
    expect(wrapper.find('button').attributes('aria-disabled')).toBe('true');
  });
});
