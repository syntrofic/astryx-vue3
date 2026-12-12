// Copyright (c) Meta Platforms, Inc. and affiliates.
// CheckboxInput 测试：SSR 结构 / 变体反射 / 原生 indeterminate / 受控与禁用守卫 /
// changeAction 乐观 busy / v-model:value。

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, provide, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import CheckboxInput from './CheckboxInput.vue';
import {CheckboxRowPressContext} from './CheckboxRowPressContext';

async function render(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({
    render: () => h(CheckboxInput as Component, {label: 'Accept terms', value: false, ...props}),
  });
  return renderToString(app);
}

function mountInput(props: Record<string, unknown> = {}) {
  return mount(CheckboxInput as Component, {
    // The press controller is delegated at window capture, as in the browser;
    // a detached Vue Test Utils root never reaches it (RTL attaches by default).
    attachTo: document.body,
    props: {label: 'Accept terms', value: false, ...props},
  });
}

/** 以 `CheckboxRowPressContext` 包裹（官方 CheckboxListItem 的 provide 形态）。 */
const RowPressHost = defineComponent({
  setup(_props, {attrs}) {
    provide(CheckboxRowPressContext, true);
    return () => h(CheckboxInput as Component, {label: 'Accept terms', value: false, ...attrs});
  },
});

describe('CheckboxInput', () => {
  it('SSR renders the stable class, data-size and a native checkbox input', async () => {
    const html = await render();
    expect(html).toContain('class="astryx-checkbox-input');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('data-astryx-pressable');
    expect(html).toContain('data-astryx-press-box');
    expect(html).toContain('astryx-checkbox-indicator');
    expect(html).toContain('Accept terms');
  });

  it('links the label to the input via for/id', async () => {
    const html = await render({id: 'terms'});
    expect(html).toContain('id="terms"');
    expect(html).toContain('for="terms"');
  });

  it('reflects size and renders the size-specific indicator', async () => {
    const html = await render({size: 'sm'});
    expect(html).toContain('data-size="sm"');
    expect(html).toContain('astryx-checkbox-input__input--sm');
  });

  it('renders checked state on the native input and indicator', async () => {
    const html = await render({value: true});
    expect(html).toContain('checked');
    expect(html).toContain('data-checked="checked"');
  });

  it('renders indeterminate via the indicator only (no aria-checked)', async () => {
    const html = await render({value: 'indeterminate'});
    expect(html).toContain('data-checked="indeterminate"');
    expect(html).not.toContain('aria-checked');
    // 原生 indeterminate 属性不能由 SSR 标记表达（官方同样不输出属性）
    expect(html).not.toMatch(/indeterminate=""/);
  });

  it('sets the native indeterminate DOM property on mount', async () => {
    const wrapper = mountInput({value: 'indeterminate'});
    const input = wrapper.find('input').element as HTMLInputElement;
    expect(input.indeterminate).toBe(true);
    expect(input.checked).toBe(false);
  });

  it('restores the indeterminate mirror when the native click clears it', async () => {
    const wrapper = mountInput({value: 'indeterminate'});
    const input = wrapper.find('input').element as HTMLInputElement;
    input.indeterminate = false;
    await wrapper.find('input').trigger('change');
    await nextTick();
    expect(input.indeterminate).toBe(true);
  });

  it('isDisabled uses aria-disabled and form detachment, never native disabled', async () => {
    const html = await render({isDisabled: true, htmlName: 'agree'});
    expect(html).toContain('aria-disabled="true"');
    expect(html).toMatch(/<input[^>]*\sform\b/);
    expect(html).not.toMatch(/<input[^>]*\sdisabled/);
    expect(html).not.toContain('name="agree"');
    expect(html).not.toContain('data-astryx-pressable');
    expect(html).toContain('data-disabled="disabled"');
  });

  it('isReadOnly renders readOnly + aria-readonly', async () => {
    const html = await render({isReadOnly: true, value: true});
    expect(html).toMatch(/readonly/i);
    expect(html).toContain('aria-readonly="true"');
  });

  it('required adds native required, aria-required and aria-invalid=false', async () => {
    const html = await render({isRequired: true});
    expect(html).toMatch(/required/);
    expect(html).toContain('aria-required="true"');
    expect(html).toContain('aria-invalid="false"');
    expect(html).toContain('Required');
  });

  it('optional shows the Optional marker', async () => {
    const html = await render({isOptional: true});
    expect(html).toContain('Optional');
    expect(html).not.toContain('aria-required');
  });

  it('description is linked through aria-describedby', async () => {
    const html = await render({description: 'Weekly updates'});
    expect(html).toContain('aria-describedby=');
    expect(html).toContain('Weekly updates');
    // 连线完整性：aria-describedby 指向存在的 id
    const describedBy = html.match(/aria-describedby="([^"]+)"/)?.[1];
    expect(describedBy).toBeTruthy();
    expect(html).toContain(`id="${describedBy}"`);
    const root = document.createElement('div');
    root.innerHTML = html;
    expect(root.querySelector('.astryx-checkbox-input__label-wrapper .astryx-field-label__description')?.id).toBe(describedBy);
  });

  it('error status renders a detached FieldStatus and aria-invalid=true', async () => {
    const html = await render({status: {type: 'error', message: 'Required'}});
    expect(html).toContain('astryx-field-status');
    expect(html).toContain('data-type="error"');
    expect(html).toContain('data-variant="detached"');
    expect(html).toContain('aria-invalid="true"');
  });

  it('emits update:value and change on user toggle', async () => {
    const onChange = vi.fn();
    const wrapper = mountInput({onChange});
    const input = wrapper.find('input');
    (input.element as HTMLInputElement).checked = true;
    await input.trigger('change');
    expect(wrapper.emitted('update:value')?.[0]).toEqual([true]);
    expect(wrapper.emitted('change')?.[0]?.[0]).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('blocked when disabled or read-only', async () => {
    for (const props of [{isDisabled: true}, {isReadOnly: true}]) {
      const onChange = vi.fn();
      const wrapper = mountInput({...props, onChange});
      const input = wrapper.find('input');
      (input.element as HTMLInputElement).checked = true;
      await input.trigger('change');
      expect(wrapper.emitted('update:value')).toBeUndefined();
      expect(onChange).not.toHaveBeenCalled();
    }
  });

  it('changeAction marks the control busy and restores after settling', async () => {
    let resolveAction: () => void = () => {};
    const changeAction = vi.fn(
      () => new Promise<void>(resolve => {
        resolveAction = resolve;
      }),
    );
    const wrapper = mountInput({changeAction});
    const input = wrapper.find('input');
    (input.element as HTMLInputElement).checked = true;
    await input.trigger('change');
    await nextTick();
    expect(wrapper.find('input').attributes('aria-busy')).toBe('true');
    expect(wrapper.html()).toContain('astryx-spinner');
    resolveAction();
    await vi.waitFor(() => {
      expect(wrapper.find('input').attributes('aria-busy')).toBeUndefined();
    });
  });

  it('supports v-model:value', async () => {
    const Host = defineComponent({
      components: {CheckboxInput},
      data: () => ({agreed: false}),
      template: `<CheckboxInput label="Accept" :value="agreed" @update:value="agreed = $event" />`,
    });
    const wrapper = mount(Host);
    const input = wrapper.find('input');
    (input.element as HTMLInputElement).checked = true;
    await input.trigger('change');
    expect((wrapper.vm as unknown as {agreed: boolean}).agreed).toBe(true);
    await nextTick();
    expect((wrapper.find('input').element as HTMLInputElement).checked).toBe(true);
  });

  it('supports the non-controlled defaultValue path', async () => {
    const wrapper = mountInput({value: undefined, defaultValue: true});
    await nextTick();
    expect((wrapper.find('input').element as HTMLInputElement).checked).toBe(true);
  });

  it('wires the indicatorScope hover marker to the row after mount', async () => {
    const on = mountInput();
    await nextTick();
    expect(
      on.find('.astryx-checkbox-input__row').attributes('data-astryx-indicator-scope'),
    ).toBe('');
    const off = mountInput({isDisabled: true});
    await nextTick();
    expect(
      off.find('.astryx-checkbox-input__row').attributes('data-astryx-indicator-scope'),
    ).toBeUndefined();
  });

  it('uses the hidden tooltip description for the disabled reason in SSR', async () => {
    const html = await render({isDisabled: true, disabledMessage: 'Managed by admin'});
    const root = document.createElement('div');
    root.innerHTML = html;
    const copy = root.querySelector<HTMLElement>('[data-astryx-tooltip-description]');
    expect(copy?.hidden).toBe(true);
    expect(copy?.textContent).toBe('Managed by admin');
    expect(root.querySelector('input')?.getAttribute('aria-describedby')).toBe(copy?.id);
    expect(root.querySelector('[role="tooltip"]')).toBeNull();
  });

  it('disabledMessage 的 Tooltip 已接线：水合后聚焦打开 Tooltip 层', async () => {
    const wrapper = mount(CheckboxInput as Component, {
      attachTo: document.body,
      props: {
        label: 'Accept terms',
        value: false,
        isDisabled: true,
        disabledMessage: 'Managed by admin',
      },
    });
    await nextTick();
    const inputEl = wrapper.find('input').element as HTMLInputElement;
    const id = inputEl.getAttribute('aria-describedby')!;
    const copy = document.getElementById(id);
    expect(copy?.hidden).toBe(true);
    inputEl.focus();
    await nextTick();
    await nextTick();
    const layer = document.body.querySelector<HTMLElement>('[role="tooltip"]');
    expect(layer).not.toBeNull();
    expect(layer?.textContent).toContain('Managed by admin');
    expect(inputEl.getAttribute('aria-describedby')).toBe(id);
    expect(copy?.isConnected).toBe(false);
    expect(document.getElementById(id)).toBe(layer?.firstElementChild);
    wrapper.unmount();
  });

  it('width reflects as an inline CSS variable on the root', async () => {
    const html = await render({width: 240});
    expect(html).toContain('--astryx-checkbox-input-width:240px');
    const percent = await render({width: '100%'});
    expect(percent).toContain('--astryx-checkbox-input-width:100%');
  });

  // G29：fine-pointer 按压漆。官方 `paintsFinePointerPress` 为真的表面（拥有
  // `data-astryx-press-box`）在鼠标按住时由控制器写 data-astryx-press="on"；Vue 的
  // 共享控制器只覆盖 coarse 主指针，组件行监听补写同一属性（漆仍是同一套 CSS）。
  it('paints the fine-pointer pressed layer on a primary mouse press (G29)', () => {
    const wrapper = mountInput();
    const row = wrapper.find('.astryx-checkbox-input__row').element as HTMLElement;
    expect(row.getAttribute('data-astryx-press')).toBeNull();
    row.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        pointerType: 'mouse',
        button: 0,
        pointerId: 1,
      }),
    );
    expect(row.getAttribute('data-astryx-press')).toBe('on');
    // 释放走官方的 fading 段（淡出由 CSS 的 --astryx-press-alpha 动画承担）。
    window.dispatchEvent(
      new PointerEvent('pointerup', {pointerType: 'mouse', button: 0, pointerId: 1}),
    );
    expect(row.getAttribute('data-astryx-press')).toBe('fading');
    wrapper.unmount();
  });

  it('does not paint the fine-pointer press for a non-primary button (G29)', () => {
    const wrapper = mountInput();
    const row = wrapper.find('.astryx-checkbox-input__row').element as HTMLElement;
    row.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        pointerType: 'mouse',
        button: 2,
        pointerId: 1,
      }),
    );
    expect(row.getAttribute('data-astryx-press')).toBeNull();
    wrapper.unmount();
  });

  it('does not paint the fine-pointer press when disabled or on a row-owned surface (G29)', () => {
    for (const mountCase of [
      () => mountInput({isDisabled: true}),
      // CheckboxList 行（CheckboxRowPressContext）拥有按压：本组件不代画外层行的漆。
      () => mount(RowPressHost),
    ]) {
      const wrapper = mountCase();
      const row = wrapper.find('.astryx-checkbox-input__row').element as HTMLElement;
      row.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          pointerType: 'mouse',
          button: 0,
          pointerId: 1,
        }),
      );
      expect(row.getAttribute('data-astryx-press')).toBeNull();
      wrapper.unmount();
    }
  });

  it('still paints the press on a read-only checkbox (official ownsPress)', () => {
    const wrapper = mountInput({isReadOnly: true, value: true});
    const row = wrapper.find('.astryx-checkbox-input__row').element as HTMLElement;
    row.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        pointerType: 'mouse',
        button: 0,
        pointerId: 1,
      }),
    );
    expect(row.getAttribute('data-astryx-press')).toBe('on');
    wrapper.unmount();
  });
});
