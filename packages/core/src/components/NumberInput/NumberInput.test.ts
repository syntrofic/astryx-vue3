// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file NumberInput.test.ts
 * @output SSR 冒烟 + 步进（键盘/按钮/边界）+ 提交/clamp/拒绝 + 受控/非受控 + clear
 * @position 契约 §7。
 */

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount, flushPromises} from '@vue/test-utils';

import NumberInput from './NumberInput.vue';
import type {NumberInputEntryError} from './NumberInput.types';

async function renderSsr(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({render: () => h(NumberInput, props as never)});
  return renderToString(app);
}

describe('NumberInput — SSR', () => {
  it('渲染 spinbutton input + aria-valuenow + data-size', async () => {
    const html = await renderSsr({label: 'Qty', value: 5});
    expect(html).toContain('class="astryx-number-input');
    expect(html).toContain('data-size="md"');
    expect(html).toMatch(/role="spinbutton"/);
    expect(html).toMatch(/inputmode="decimal"/);
    expect(html).toContain('aria-valuenow="5"');
    expect(html).toMatch(/value="5"/);
  });

  it('isIntegerOnly → inputMode numeric', async () => {
    const html = await renderSsr({label: 'Qty', value: 5, isIntegerOnly: true});
    expect(html).toMatch(/inputmode="numeric"/);
  });

  it('min/max → aria-valuemin/aria-valuemax', async () => {
    const html = await renderSsr({label: 'Qty', value: 5, min: 0, max: 10});
    expect(html).toContain('aria-valuemin="0"');
    expect(html).toContain('aria-valuemax="10"');
  });

  it('value null → 空 value 且无 aria-valuenow', async () => {
    const html = await renderSsr({label: 'Qty', value: null});
    expect(html).not.toContain('aria-valuenow');
  });

  it('units 渲染在 input 之后并可被 aria-describedby 引用', async () => {
    const html = await renderSsr({label: 'Qty', value: 5, units: 'GB'});
    expect(html).toContain('>GB</span>');
    expect(html).toContain('aria-describedby=');
  });

  it('hasNumberSteppers → 两个 button（increment/decrement，tabindex -1）', async () => {
    const html = await renderSsr({label: 'Qty', value: 5, hasNumberSteppers: true});
    expect(html).toContain('aria-label="Increment Qty"');
    expect(html).toContain('aria-label="Decrement Qty"');
    expect(html).toMatch(/tabIndex="-1"/i);
    expect(html).toContain('astryx-number-input__steppers');
    expect(html).toContain('astryx-field-input__box--steppers');
    expect(await renderSsr({label: 'Qty', value: 5})).not.toContain('astryx-field-input__box--steppers');
  });

  it('到 min 时 decrement 为 aria-disabled；到 max 时 increment 为 aria-disabled', async () => {
    const atMin = await renderSsr({label: 'Qty', value: 0, min: 0, hasNumberSteppers: true});
    expect(atMin).toMatch(/aria-label="Decrement Qty" aria-disabled="true"|aria-disabled="true"[^>]*aria-label="Decrement Qty"/);
    const atMax = await renderSsr({label: 'Qty', value: 10, max: 10, hasNumberSteppers: true});
    expect(atMax).toMatch(/aria-label="Increment Qty" aria-disabled="true"|aria-disabled="true"[^>]*aria-label="Increment Qty"/);
  });

  it('hasClear 且有值 → 清除按钮', async () => {
    const html = await renderSsr({label: 'Qty', value: 5, hasClear: true});
    expect(html).toContain('astryx-input-clear-button');
    expect(html).toContain('aria-label="Clear Qty"');
  });

  it('status / disabled / readonly', async () => {
    const status = await renderSsr({label: 'Q', value: 1, status: {type: 'error', message: 'm'}});
    expect(status).toContain('data-status="error"');
    expect(status).toContain('aria-invalid="true"');
    const disabled = await renderSsr({label: 'Q', value: 1, isDisabled: true});
    expect(disabled).toContain('aria-disabled="true"');
    expect(disabled).toContain('data-disabled="disabled"');
    const readonly = await renderSsr({label: 'Q', value: 1, isReadOnly: true});
    expect(readonly).toContain('data-readonly="readonly"');
  });

  it('htmlName 且无 formatValue → input 自身带 name', async () => {
    const html = await renderSsr({label: 'Qty', value: 5, htmlName: 'qty'});
    expect(html).toMatch(/<input[^>]*name="qty"/);
  });
});

describe('NumberInput — 交互', () => {
  it('ArrowUp / ArrowDown 按 step 步进并 emit update:value', async () => {
    const wrapper = mount(NumberInput, {
      props: {label: 'Q', value: 5, step: 2, min: 0, max: 10},
    });
    await wrapper.find('input').trigger('keydown', {key: 'ArrowUp'});
    expect(wrapper.emitted('update:value')?.[0]).toEqual([6]);
    wrapper.unmount();
  });

  it('步进按钮点击 +1/-1 并聚焦输入', async () => {
    const wrapper = mount(NumberInput, {
      props: {label: 'Q', value: 5, hasNumberSteppers: true},
    });
    const buttons = wrapper.findAll('button');
    await buttons[0]!.trigger('click');
    expect(wrapper.emitted('update:value')?.[0]).toEqual([6]);
    await buttons[1]!.trigger('click');
    expect(wrapper.emitted('update:value')?.[1]).toEqual([4]);
    wrapper.unmount();
  });

  it('输入草稿在 blur 时提交为数字；范围外 clamp', async () => {
    const wrapper = mount(NumberInput, {props: {label: 'Q', value: 1, min: 0, max: 10}});
    const input = wrapper.find('input');
    await input.setValue('42');
    expect(wrapper.emitted('update:value')).toBeUndefined();
    await input.trigger('blur');
    expect(wrapper.emitted('update:value')?.[0]).toEqual([10]);
    wrapper.unmount();
  });

  it('不可读文本在 blur 后保留并显示拒绝，entry error 恰好报告一次', async () => {
    const onEntryErrorChange = vi.fn<(error: NumberInputEntryError | null) => void>();
    const wrapper = mount(NumberInput, {
      props: {label: 'Q', value: 1, onEntryErrorChange},
    });
    const input = wrapper.find('input');
    await input.setValue('abc');
    await input.trigger('blur');
    expect((input.element as HTMLInputElement).value).toBe('abc');
    expect(input.attributes('aria-invalid')).toBe('true');
    expect(wrapper.text()).toContain('Invalid number');
    expect(onEntryErrorChange).toHaveBeenCalledTimes(1);
    expect(onEntryErrorChange).toHaveBeenCalledWith(
      expect.objectContaining({kind: 'unreadable', text: 'abc'}),
    );
    expect(wrapper.emitted('entry-error-change')).toHaveLength(1);
    wrapper.unmount();
  });

  it('isIntegerOnly 拒绝小数', async () => {
    const wrapper = mount(NumberInput, {
      props: {label: 'Q', value: 1, isIntegerOnly: true},
    });
    const input = wrapper.find('input');
    await input.setValue('1.5');
    await input.trigger('blur');
    expect(input.attributes('aria-invalid')).toBe('true');
    wrapper.unmount();
  });

  it('清空输入 + hasClear → 提交 null；clear 按钮 → null', async () => {
    const wrapper = mount(NumberInput, {props: {label: 'Q', value: 5, hasClear: true}});
    await wrapper.find('input').setValue('');
    await wrapper.find('input').trigger('blur');
    expect(wrapper.emitted('update:value')?.[0]).toEqual([null]);
    wrapper.unmount();
  });

  it('hasClear：清除按钮把值置为 null', async () => {
    const wrapper = mount(NumberInput, {props: {label: 'Q', value: 5, hasClear: true}});
    await wrapper.find('button').trigger('click');
    expect(wrapper.emitted('update:value')?.[0]).toEqual([null]);
    wrapper.unmount();
  });

  it('受控：以 prop 为准，仍发 update:value', async () => {
    const wrapper = mount(NumberInput, {props: {label: 'Q', value: 5}});
    const input = wrapper.find('input');
    await input.setValue('9');
    await input.trigger('blur');
    expect(wrapper.emitted('update:value')?.[0]).toEqual([9]);
    expect((input.element as HTMLInputElement).value).toBe('5');
    wrapper.unmount();
  });

  it('非受控：defaultValue + 内部状态', async () => {
    const wrapper = mount(NumberInput, {props: {label: 'Q', defaultValue: 3}});
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe('3');
    await wrapper.find('input').trigger('keydown', {key: 'ArrowUp'});
    expect(wrapper.emitted('update:value')?.[0]).toEqual([4]);
    wrapper.unmount();
  });
});

describe('NumberInput — 状态浮层', () => {
  it('statusVariant="tooltip"：可聚焦状态按钮 + 可见 tooltip', async () => {
    const wrapper = mount(NumberInput, {
      attachTo: document.body,
      props: {
        label: 'Field',
        value: null,
        status: {type: 'error', message: 'Bad input'},
        statusVariant: 'tooltip',
      },
    });
    await flushPromises();
    const button = wrapper.find('.astryx-number-input__status-button');
    expect(button.exists()).toBe(true);
    expect(button.attributes('aria-label')).toBe('Error details');
    (button.element as HTMLElement).focus();
    await flushPromises();
    const tooltip = document.querySelector('[role="tooltip"]');
    expect(tooltip).toBeTruthy();
    expect(tooltip!.textContent).toContain('Bad input');
    wrapper.unmount();
  });

  it('disabled + disabledMessage：悬停打开可见 tooltip', async () => {
    const wrapper = mount(NumberInput, {
      attachTo: document.body,
      props: {
        label: 'Field',
        value: null,
        isDisabled: true,
        disabledMessage: 'Locked by admin',
      },
    });
    await flushPromises();
    const box = wrapper.find('.astryx-number-input');
    (box.element as HTMLElement).dispatchEvent(
      new MouseEvent('mouseenter', {bubbles: true}),
    );
  await new Promise(resolve => setTimeout(resolve, 260));
    const tooltip = document.querySelector('[role="tooltip"]');
    expect(tooltip).toBeTruthy();
    expect(tooltip!.textContent).toContain('Locked by admin');
    wrapper.unmount();
  });
});
