// Copyright (c) Meta Platforms, Inc. and affiliates.
// ButtonGroup 测试：组上下文（尺寸/禁用/连接样式）+ 单 Tab 停靠点 + 方向键导航。

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import ButtonGroup from './ButtonGroup.vue';
import Button from '../Button/Button.vue';

async function render(
  props: Record<string, unknown> = {},
  slots: Record<string, () => unknown> = {},
): Promise<string> {
  const app = createSSRApp({
    render: () => h(ButtonGroup as Component, props, slots),
  });
  return renderToString(app);
}

function mountGroup(
  props: Record<string, unknown> = {},
  labels = ['Copy', 'Cut', 'Paste'],
) {
  return mount(ButtonGroup as Component, {
    props,
    slots: {
      default: () =>
        labels.map(label =>
          h(Button as Component, {key: label, label, variant: 'secondary'}),
        ),
    },
    attachTo: document.body,
  });
}

describe('ButtonGroup', () => {
  it('SSR renders role=group with theme data attributes', async () => {
    const html = await render(
      {label: 'Actions', size: 'sm', orientation: 'vertical', elevation: 'med'},
      {default: () => 'content'},
    );
    expect(html).toContain('class="astryx-button-group');
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Actions"');
    expect(html).toContain('data-size="sm"');
    expect(html).toContain('data-orientation="vertical"');
    expect(html).toContain('data-elevation="med"');
    expect(html).toContain('astryx-button-group--vertical');
  });

  it('does not emit aria-disabled when enabled', async () => {
    const html = await render({label: 'Actions'}, {default: () => 'x'});
    expect(html).not.toContain('aria-disabled');
  });

  it('disabled group reflects aria-disabled and disables members', async () => {
    const html = await render({label: 'Actions', isDisabled: true}, {
      default: () => h(Button as Component, {label: 'Copy'}),
    });
    expect(html).toContain('aria-disabled="true"');
    // 成员 Button 通过组上下文获得 aria-disabled
    const memberTags = html.match(/aria-disabled="true"/g) ?? [];
    expect(memberTags.length).toBe(2);
  });

  it('passes the group size to members that do not set their own', async () => {
    const html = await render({label: 'Actions', size: 'lg'}, {
      default: () => [
        h(Button as Component, {label: 'Copy'}),
        h(Button as Component, {label: 'Cut', size: 'sm'}),
      ],
    });
    expect(html).toContain('data-size="lg"');
    expect(html).toContain('data-size="sm"');
  });

  it('applies connected group styles to members (grouped modifier + orientation)', async () => {
    const html = await render({label: 'Actions'}, {
      default: () => h(Button as Component, {label: 'Copy'}),
    });
    expect(html).toContain('astryx-button--grouped');
    expect(html).toContain('astryx-button--group-horizontal');
  });

  it('roving tabindex: one tab stop on mount', async () => {
    const wrapper = mountGroup();
    await nextTick();
    const buttons = wrapper.findAll('button');
    expect(buttons[0]?.attributes('tabindex')).toBe('0');
    expect(buttons[1]?.attributes('tabindex')).toBe('-1');
    expect(buttons[2]?.attributes('tabindex')).toBe('-1');
    wrapper.unmount();
  });

  it('arrow keys move focus along the orientation and wrap', async () => {
    const wrapper = mountGroup();
    await nextTick();
    const buttons = wrapper.findAll('button');
    (buttons[0]?.element as HTMLButtonElement).focus();
    await wrapper.trigger('keydown', {key: 'ArrowRight'});
    expect(document.activeElement).toBe(buttons[1]?.element);
    await wrapper.trigger('keydown', {key: 'ArrowRight'});
    expect(document.activeElement).toBe(buttons[2]?.element);
    await wrapper.trigger('keydown', {key: 'ArrowRight'});
    expect(document.activeElement).toBe(buttons[0]?.element);
    wrapper.unmount();
  });

  it('vertical group responds to ArrowUp/ArrowDown', async () => {
    const wrapper = mountGroup({orientation: 'vertical'});
    await nextTick();
    const buttons = wrapper.findAll('button');
    (buttons[0]?.element as HTMLButtonElement).focus();
    await wrapper.trigger('keydown', {key: 'ArrowDown'});
    expect(document.activeElement).toBe(buttons[1]?.element);
    await wrapper.trigger('keydown', {key: 'ArrowUp'});
    expect(document.activeElement).toBe(buttons[0]?.element);
    wrapper.unmount();
  });

  it('Home and End jump to the ends', async () => {
    const wrapper = mountGroup();
    await nextTick();
    const buttons = wrapper.findAll('button');
    (buttons[1]?.element as HTMLButtonElement).focus();
    await wrapper.trigger('keydown', {key: 'End'});
    expect(document.activeElement).toBe(buttons[2]?.element);
    await wrapper.trigger('keydown', {key: 'Home'});
    expect(document.activeElement).toBe(buttons[0]?.element);
    wrapper.unmount();
  });

  it('a fully disabled group keeps one tab stop (official keepDisabledGroupStop)', async () => {
    const wrapper = mountGroup({isDisabled: true});
    await nextTick();
    const buttons = wrapper.findAll('button');
    expect(buttons[0]?.attributes('tabindex')).toBe('0');
    expect(buttons[1]?.attributes('tabindex')).toBe('-1');
    wrapper.unmount();
  });

  it('forwards caller keydown handlers and xstyle', async () => {
    const onKeydown = vi.fn();
    const wrapper = mountGroup({onKeydown, xstyle: {marginTop: '8px'}});
    await nextTick();
    await wrapper.trigger('keydown', {key: 'ArrowRight'});
    expect(onKeydown).toHaveBeenCalled();
    expect((wrapper.element as HTMLElement).style.marginTop).toBe('8px');
    wrapper.unmount();
  });
});
