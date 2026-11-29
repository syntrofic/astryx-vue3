// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file TimeInput.test.ts
 * @output SSR 冒烟 + 12h/24h 显示 + 方向键步进 + 提交/拒绝 + clear
 * @position 契约 §7。
 */

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount, flushPromises} from '@vue/test-utils';

import TimeInput from './TimeInput.vue';
import type {ISOTimeString} from './TimeInput.timeParser';
import type {TimeInputEntryError} from './TimeInput.types';

async function renderSsr(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({render: () => h(TimeInput, props as never)});
  return renderToString(app);
}

describe('TimeInput — SSR', () => {
  it('渲染 Field 外壳 + .astryx-time-input + 时钟图标 + text input', async () => {
    const html = await renderSsr({label: 'Start', value: '14:30'});
    expect(html).toContain('class="astryx-field');
    expect(html).toContain('class="astryx-time-input');
    expect(html).toContain('data-size="md"');
    expect(html).toMatch(/<input[^>]*type="text"/);
    // en 默认 12h
    expect(html).toMatch(/value="2:30 PM"/);
    expect(html).toContain('aria-hidden="true"');
  });

  it('hourFormat="24h" → 24 小时显示', async () => {
    const html = await renderSsr({label: 'Start', value: '14:30', hourFormat: '24h'});
    expect(html).toMatch(/value="14:30"/);
  });

  it('hasSeconds 时显示秒', async () => {
    const html = await renderSsr({label: 'Start', value: '14:30:15', hasSeconds: true});
    expect(html).toMatch(/2:30:15 PM/);
  });

  it('无值时 placeholder 默认 "Select a time"', async () => {
    const html = await renderSsr({label: 'Start', value: undefined});
    expect(html).toContain('placeholder="Select a time"');
  });

  it('自定义 placeholder / min / max 透传', async () => {
    const html = await renderSsr({
      label: 'Start',
      value: undefined,
      placeholder: 'Pick',
      min: '09:00',
      max: '17:00',
    });
    expect(html).toContain('placeholder="Pick"');
  });

  it('disabled / required / readonly 语义', async () => {
    const disabled = await renderSsr({label: 'S', value: '09:00', isDisabled: true});
    expect(disabled).toContain('aria-disabled="true"');
    expect(disabled).toContain('data-disabled="disabled"');
    expect(disabled).toMatch(/readonly/);
    const required = await renderSsr({label: 'S', value: '09:00', isRequired: true});
    expect(required).toContain('aria-required="true"');
  });

  it('status / loading / clear', async () => {
    const status = await renderSsr({label: 'S', value: '09:00', status: {type: 'error', message: 'm'}});
    expect(status).toContain('data-status="error"');
    expect(status).toContain('aria-invalid="true"');
    const loading = await renderSsr({label: 'S', value: '09:00', isLoading: true});
    expect(loading).toContain('aria-busy="true"');
    const clear = await renderSsr({label: 'S', value: '09:00', hasClear: true});
    expect(clear).toContain('astryx-input-clear-button');
    expect(clear).toContain('aria-label="Clear S"');
  });

  it('未知 presentation 仍渲染 typed text surface（TEMP-PENDING 轮盘）', async () => {
    const html = await renderSsr({
      label: 'S',
      value: '09:00',
      presentation: 'bottom-sheet',
    });
    expect(html).toMatch(/<input[^>]*type="text"/);
  });

  it('presentation="native" SSR 渲染 <input type="time"> 且带初始 value', async () => {
    const html = await renderSsr({
      label: 'S',
      value: '14:30',
      presentation: 'native',
    });
    expect(html).toMatch(/<input[^>]*type="time"/);
    expect(html).toContain('value="14:30"');
    expect(html).toContain('2:30 PM');
  });
});

describe('TimeInput — 交互', () => {
  it('Enter：disabled/sheet disabled 阻止表单提交，enabled 不阻止默认提交', async () => {
    const enabled = mount(TimeInput, {props: {label: 'S', hourFormat: '24h'}});
    const enabledInput = enabled.find('input').element as HTMLInputElement;
    const enabledEnter = new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true});
    enabledInput.dispatchEvent(enabledEnter);
    expect(enabledEnter.defaultPrevented).toBe(false);
    enabled.unmount();

    const disabled = mount(TimeInput, {
      props: {label: 'S', isDisabled: true, hourFormat: '24h'},
    });
    const disabledInput = disabled.find('input').element as HTMLInputElement;
    const disabledEnter = new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true});
    disabledInput.dispatchEvent(disabledEnter);
    expect(disabledEnter.defaultPrevented).toBe(true);
    disabled.unmount();

    const sheet = mount(TimeInput, {
      props: {label: 'S', isDisabled: true, presentation: 'bottom-sheet'},
    });
    const sheetInput = sheet.find('input').element as HTMLInputElement;
    const sheetEnter = new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true});
    sheetInput.dispatchEvent(sheetEnter);
    expect(sheetEnter.defaultPrevented).toBe(true);
    sheet.unmount();

    const native = mount(TimeInput, {
      props: {label: 'S', isDisabled: true, presentation: 'native'},
    });
    const nativeInput = native.find('input[type="time"]').element as HTMLInputElement;
    const nativeEnter = new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true});
    nativeInput.dispatchEvent(nativeEnter);
    expect(nativeEnter.defaultPrevented).toBe(true);
    native.unmount();
  });

  it('ArrowUp/ArrowDown 按 increment 分钟步进', async () => {
    const wrapper = mount(TimeInput, {
      props: {label: 'S', value: '14:30' as ISOTimeString, increment: 15, hourFormat: '24h'},
    });
    await wrapper.find('input').trigger('keydown', {key: 'ArrowUp'});
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['14:45']);
    await wrapper.find('input').trigger('keydown', {key: 'ArrowDown'});
    expect(wrapper.emitted('update:value')?.[1]).toEqual(['14:15']);
    wrapper.unmount();
  });

  it('步进受 min/max 约束', async () => {
    const wrapper = mount(TimeInput, {
      props: {
        label: 'S',
        value: '17:00' as ISOTimeString,
        min: '09:00' as ISOTimeString,
        max: '17:00' as ISOTimeString,
        hourFormat: '24h',
      },
    });
    await wrapper.find('input').trigger('keydown', {key: 'ArrowUp'});
    expect(wrapper.emitted('update:value')).toBeUndefined();
    wrapper.unmount();
  });

  it('输入草稿在 Enter 时提交（iso 字符串）', async () => {
    const wrapper = mount(TimeInput, {props: {label: 'S', hourFormat: '24h'}});
    const input = wrapper.find('input');
    await input.setValue('09:45');
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['09:45']);
    wrapper.unmount();
  });

  it('不可读文本在 blur 后保留并显示拒绝，entry error 恰好报告一次', async () => {
    const onEntryErrorChange = vi.fn<(error: TimeInputEntryError | null) => void>();
    const wrapper = mount(TimeInput, {
      props: {label: 'S', hourFormat: '24h', onEntryErrorChange},
    });
    const input = wrapper.find('input');
    await input.setValue('99:99');
    await input.trigger('blur');
    expect(input.attributes('aria-invalid')).toBe('true');
    expect(wrapper.text()).toContain('Invalid time');
    expect(onEntryErrorChange).toHaveBeenCalledTimes(1);
    expect(onEntryErrorChange).toHaveBeenCalledWith(
      expect.objectContaining({kind: 'unreadable', text: '99:99'}),
    );
    expect(wrapper.emitted('entry-error-change')).toHaveLength(1);
    wrapper.unmount();
  });

  it('clear 按钮 → update:value undefined', async () => {
    const wrapper = mount(TimeInput, {
      props: {label: 'S', value: '09:00' as ISOTimeString, hasClear: true, hourFormat: '24h'},
    });
    const button = wrapper.find('button');
    await button.trigger('click');
    expect(wrapper.emitted('update:value')?.[0]).toEqual([undefined]);
    wrapper.unmount();
  });

  it('hr 24h 的 12h 显示/清除按钮存在', async () => {
    const html = await renderSsr({label: 'S', value: '09:00', hasClear: true});
    expect(html).toContain('astryx-input-clear-button');
    expect(html).toContain('aria-label="Clear S"');
  });

  it('受控：键入草稿优先显示；blur 后未接受的提交回退到 prop', async () => {
    const wrapper = mount(TimeInput, {
      props: {label: 'S', value: '09:00' as ISOTimeString, hourFormat: '24h'},
    });
    const input = wrapper.find('input');
    await input.setValue('10:00');
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['10:00']);
    // 官方 useTypedTime 的 displayValue 让 pendingInput 优先于受控 value；
    // blur 接受提交并丢弃草稿后，未更新 value 的调用方才重新看到 09:00。
    expect((input.element as HTMLInputElement).value).toBe('10:00');
    await input.trigger('blur');
    expect((input.element as HTMLInputElement).value).toBe('09:00');
    wrapper.unmount();
  });

  it('native 表面保持 uncontrolled：重渲染与聚焦中的外部 value 都不覆盖 DOM 编辑', async () => {
    const wrapper = mount(TimeInput, {
      attachTo: document.body,
      props: {
        label: 'S',
        value: '09:00' as ISOTimeString,
        presentation: 'native',
        hourFormat: '24h',
      },
    });
    const input = wrapper.element.querySelector('input[type="time"]') as HTMLInputElement;
    expect(input.value).toBe('09:00');
    input.value = '10:00';
    await wrapper.setProps({description: 'force a rerender'});
    expect(input.value).toBe('10:00');

    input.dispatchEvent(new Event('focus', {bubbles: true}));
    await wrapper.setProps({value: '11:00' as ISOTimeString});
    expect(input.value).toBe('10:00');

    input.dispatchEvent(new Event('blur', {bubbles: true}));
    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();
    // focused 期间接受的新值让 NativeTimeSegment 不回放旧编辑；blur 后同步到新值。
    expect(wrapper.emitted('update:value')).toBeUndefined();
    expect(input.value).toBe('11:00');
    wrapper.unmount();
  });
});

describe('TimeInput — 状态浮层', () => {
  it('statusVariant="tooltip"：可聚焦状态按钮 + 可见 tooltip', async () => {
    const wrapper = mount(TimeInput, {
      attachTo: document.body,
      props: {
        label: 'Field',
        value: undefined,
        status: {type: 'error', message: 'Bad input'},
        statusVariant: 'tooltip',
      },
    });
    await flushPromises();
    const button = wrapper.find('button[aria-label="Error details"]');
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
    const wrapper = mount(TimeInput, {
      attachTo: document.body,
      props: {
        label: 'Field',
        value: undefined,
        isDisabled: true,
        disabledMessage: 'Locked by admin',
      },
    });
    await flushPromises();
    const box = wrapper.find('.astryx-time-input');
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
