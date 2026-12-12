// Copyright (c) Meta Platforms, Inc. and affiliates.
// Switch 测试：SSR 结构 / role="switch" / data-* 反射 / 禁用与 loading /
// changeAction 乐观 busy / labelPosition 顺序 / v-model:value。

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import Switch from './Switch.vue';

async function render(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({
    render: () => h(Switch as Component, {label: 'Enable notifications', value: false, ...props}),
  });
  return renderToString(app);
}

function mountSwitch(props: Record<string, unknown> = {}) {
  return mount(Switch as Component, {
    props: {label: 'Enable notifications', value: false, ...props},
  });
}

describe('Switch', () => {
  it('SSR renders the root, switch input and track/thumb', async () => {
    const html = await render();
    expect(html).toContain('class="astryx-switch-field');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('role="switch"');
    expect(html).toContain('astryx-switch ');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('astryx-switch-thumb');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('data-astryx-pressable');
    expect(html).toContain('data-astryx-press-holds-drag');
    expect(html).toContain('Enable notifications');
  });

  it('uses the native checked state with role=switch and no aria-checked (official)', async () => {
    const on = await render({value: true});
    expect(on).toContain('checked');
    expect(on).toContain('data-checked="checked"');
    expect(on).not.toContain('aria-checked');
    const off = await render({value: false});
    expect(off).not.toContain('data-checked');
  });

  it('reflects size on track and thumb', async () => {
    const html = await render({size: 'sm', value: true});
    expect(html).toContain('data-size="sm"');
    expect(html).toContain('astryx-switch--sm');
    expect(html).toContain('astryx-switch-thumb--sm-on');
  });

  it('reflects labelPosition / labelSpacing as conditional data attributes', async () => {
    const defaults = await render();
    expect(defaults).not.toContain('data-label-position');
    expect(defaults).not.toContain('data-label-spacing');
    const start = await render({labelPosition: 'start'});
    expect(start).toContain('data-label-position="start"');
    const spread = await render({labelSpacing: 'spread'});
    expect(spread).toContain('data-label-spacing="spread"');
    expect(spread).toContain('astryx-switch-field__row--spread');
  });

  it('puts the label before the control when labelPosition=start', async () => {
    const html = await render({labelPosition: 'start'});
    expect(html.indexOf('astryx-field-label')).toBeLessThan(
      html.indexOf('astryx-switch-field__wrapper'),
    );
  });

  it('isDisabled uses aria-disabled and form detachment, never native disabled', async () => {
    const html = await render({isDisabled: true, htmlName: 'notifications'});
    expect(html).toContain('aria-disabled="true"');
    expect(html).toMatch(/<input[^>]*\sform\b/);
    expect(html).not.toMatch(/<input[^>]*\sdisabled/);
    expect(html).not.toContain('name="notifications"');
    expect(html).not.toContain('data-astryx-pressable');
    expect(html).toContain('data-disabled="disabled"');
  });

  it('required adds native required, aria-required and aria-invalid=false', async () => {
    const html = await render({isRequired: true});
    expect(html).toMatch(/<input[^>]*\srequired/);
    expect(html).toContain('aria-required="true"');
    expect(html).toContain('aria-invalid="false"');
    expect(html).toContain('Required');
  });

  it('description is linked through aria-describedby', async () => {
    const html = await render({description: 'Darker scheme'});
    expect(html).toContain('Darker scheme');
    const describedBy = html.match(/aria-describedby="([^"]+)"/)?.[1];
    expect(describedBy).toBeTruthy();
    expect(html).toContain(`id="${describedBy}"`);
    const root = document.createElement('div');
    root.innerHTML = html;
    expect(root.querySelector('.astryx-switch-field__label-wrapper .astryx-field-label__description')?.id).toBe(describedBy);
  });

  it('error status renders a detached FieldStatus and aria-invalid=true', async () => {
    const html = await render({status: {type: 'error', message: 'Locked'}});
    expect(html).toContain('astryx-field-status');
    expect(html).toContain('data-type="error"');
    expect(html).toContain('data-variant="detached"');
    expect(html).toContain('aria-invalid="true"');
  });

  it('emits update:value and change on toggle', async () => {
    const onChange = vi.fn();
    const wrapper = mountSwitch({onChange});
    const input = wrapper.find('input');
    (input.element as HTMLInputElement).checked = true;
    await input.trigger('change');
    expect(wrapper.emitted('update:value')?.[0]).toEqual([true]);
    expect(wrapper.emitted('change')?.[0]?.[0]).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('does not toggle when disabled', async () => {
    const onChange = vi.fn();
    const wrapper = mountSwitch({isDisabled: true, onChange});
    const input = wrapper.find('input');
    (input.element as HTMLInputElement).checked = true;
    await input.trigger('change');
    expect(wrapper.emitted('update:value')).toBeUndefined();
    expect(onChange).not.toHaveBeenCalled();
    await nextTick();
    expect((wrapper.find('input').element as HTMLInputElement).checked).toBe(false);
  });

  it('loading renders aria-busy + spinner inside the thumb', async () => {
    const html = await render({value: true, isLoading: true});
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('astryx-spinner');
  });

  it('changeAction marks busy and settles', async () => {
    let resolveAction: () => void = () => {};
    const changeAction = vi.fn(
      () => new Promise<void>(resolve => {
        resolveAction = resolve;
      }),
    );
    const wrapper = mountSwitch({changeAction});
    const input = wrapper.find('input');
    (input.element as HTMLInputElement).checked = true;
    await input.trigger('change');
    await nextTick();
    expect(wrapper.find('input').attributes('aria-busy')).toBe('true');
    resolveAction();
    await vi.waitFor(() => {
      expect(wrapper.find('input').attributes('aria-busy')).toBeUndefined();
    });
  });

  it('supports v-model:value', async () => {
    const Host = defineComponent({
      components: {Switch},
      data: () => ({enabled: false}),
      template: `<Switch label="Enable" :value="enabled" @update:value="enabled = $event" />`,
    });
    const wrapper = mount(Host);
    const input = wrapper.find('input');
    (input.element as HTMLInputElement).checked = true;
    await input.trigger('change');
    expect((wrapper.vm as unknown as {enabled: boolean}).enabled).toBe(true);
  });

  it('links the disabled input to one description before and after focus opens the tooltip', async () => {
    const wrapper = mount(Switch as Component, {
      attachTo: document.body,
      props: {
        label: 'Enable notifications',
        value: false,
        isDisabled: true,
        disabledMessage: 'Turned off org-wide',
      },
    });
    await nextTick();
    const input = wrapper.find('input');
    const describedBy = input.attributes('aria-describedby') ?? '';
    const copy = document.getElementById(describedBy);
    expect(copy?.hidden).toBe(true);
    expect(copy?.textContent).toBe('Turned off org-wide');
    expect(wrapper.get('.astryx-switch-field__row').attributes('aria-describedby')).toBeUndefined();
    (input.element as HTMLInputElement).focus();
    await nextTick();
    await nextTick();
    const layer = document.body.querySelector<HTMLElement>('[role="tooltip"]');
    expect(layer).not.toBeNull();
    expect(layer?.textContent).toContain('Turned off org-wide');
    expect(copy?.isConnected).toBe(false);
    expect(document.getElementById(describedBy)).toBe(layer?.firstElementChild);
    expect(input.attributes('aria-describedby')).toBe(describedBy);
    wrapper.unmount();
  });

  it('width reflects as an inline CSS variable on the root', async () => {
    const html = await render({width: 240});
    expect(html).toContain('--astryx-switch-field-width:240px');
  });

  it('isLabelHidden still renders the label for assistive tech', async () => {
    const html = await render({isLabelHidden: true});
    expect(html).toContain('Enable notifications');
    expect(html).toContain('astryx-field-label--sr-only');
  });
});
