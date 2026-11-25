// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file TextArea.test.ts
 * @output SSR 冒烟 + 枚举 data-* + 计数器 + 受控/非受控 + paste/size
 * @position 契约 §7。
 */

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount, flushPromises} from '@vue/test-utils';

import TextArea from './TextArea.vue';

async function renderSsr(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({render: () => h(TextArea, props as never)});
  return renderToString(app);
}

describe('TextArea — SSR', () => {
  it('渲染 Field 外壳 + .astryx-text-area + textarea', async () => {
    const html = await renderSsr({label: 'Notes', value: 'Hello'});
    expect(html).toContain('class="astryx-field');
    expect(html).toContain('class="astryx-text-area');
    expect(html).toContain('data-size="md"');
    expect(html).toMatch(/<textarea[^>]*rows="3"/);
    expect(html).toContain('>Hello</textarea>');
    expect(html).toContain('spellcheck="true"');
  });

  it.each<[string]>([['sm'], ['md'], ['lg']])('size="%s" → data-size', async size => {
    const html = await renderSsr({label: 'N', value: 'a', size});
    expect(html).toContain(`data-size="${size}"`);
  });

  it('rows / htmlMaxLength / placeholder / spellcheck', async () => {
    const html = await renderSsr({
      label: 'N',
      value: 'a',
      rows: 5,
      htmlMaxLength: 10,
      placeholder: 'Write',
      hasSpellCheck: false,
    });
    expect(html).toMatch(/rows="5"/);
    expect(html).toMatch(/maxlength="10"/i);
    expect(html).toContain('placeholder="Write"');
    expect(html).toContain('spellcheck="false"');
  });

  it('计数器：{count}/{limit} 且作为 aria-describedby 目标', async () => {
    const html = await renderSsr({label: 'N', value: 'abc', maxLength: 10});
    expect(html).toContain('3/10');
    expect(html).toContain('aria-describedby=');
  });

  it('超限计数器：aria-invalid + warning 图标（非颜色提示）', async () => {
    const html = await renderSsr({label: 'N', value: 'abcdefghijk', maxLength: 10});
    expect(html).toContain('11/10');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('astryx-icon');
  });

  it.each<[string]>([['error'], ['warning'], ['success']])(
    'status="%s" → data-status + attached 状态图标',
    async type => {
      const html = await renderSsr({label: 'N', value: 'a', status: {type, message: 'm'}});
      expect(html).toContain(`data-status="${type}"`);
      expect(html).toContain('astryx-input-status-icon');
    },
  );

  it('无 message 的 error → 隐藏 "Invalid value"', async () => {
    const html = await renderSsr({label: 'N', value: 'a', status: {type: 'error'}});
    expect(html).toContain('Invalid value');
  });

  it('disabled / readonly / required / loading', async () => {
    const disabled = await renderSsr({label: 'N', value: 'a', isDisabled: true});
    expect(disabled).toContain('aria-disabled="true"');
    expect(disabled).toContain('data-disabled="disabled"');
    const readonly = await renderSsr({label: 'N', value: 'a', isReadOnly: true});
    expect(readonly).toContain('data-readonly="readonly"');
    const required = await renderSsr({label: 'N', value: 'a', isRequired: true});
    expect(required).toContain('aria-required="true"');
    const loading = await renderSsr({label: 'N', value: 'a', isLoading: true});
    expect(loading).toContain('aria-busy="true"');
    expect(loading).toContain('astryx-spinner');
  });

  it('width 走 Field 的内联宽度', async () => {
    const html = await renderSsr({label: 'N', value: 'a', width: '100%'});
    expect(html).toContain('--astryx-field-width:100%');
  });
});

describe('TextArea — 交互', () => {
  it('v-model:value 双向绑定', async () => {
    let current = 'a';
    const wrapper = mount(TextArea, {
      props: {label: 'N', value: current, 'onUpdate:value': (value: string) => (current = value)},
    });
    await wrapper.find('textarea').setValue('abc');
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['abc']);
    expect((wrapper.find('textarea').element as HTMLTextAreaElement).value).toBe('a');
    wrapper.unmount();
  });

  it('非受控 defaultValue', async () => {
    const wrapper = mount(TextArea, {props: {label: 'N', defaultValue: 'start'}});
    const textarea = wrapper.find('textarea').element as HTMLTextAreaElement;
    expect(textarea.value).toBe('start');
    await wrapper.find('textarea').setValue('next');
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['next']);
    wrapper.unmount();
  });

  it('onChange prop 收到 (value, event)', async () => {
    const calls: Array<[string, Event]> = [];
    const wrapper = mount(TextArea, {
      props: {label: 'N', value: '', onChange: (value: string, event: Event) => calls.push([value, event])},
    });
    await wrapper.find('textarea').setValue('x');
    expect(calls[0]?.[0]).toBe('x');
    wrapper.unmount();
  });

  it('计数随输入更新（emoji 按 1 个字符计）', async () => {
    const wrapper = mount(TextArea, {props: {label: 'N', defaultValue: '', maxLength: 10}});
    await wrapper.find('textarea').setValue('👍ab');
    expect(wrapper.text()).toContain('3/10');
    wrapper.unmount();
  });

  it('disabled 时不发 update:value', async () => {
    const wrapper = mount(TextArea, {props: {label: 'N', value: 'a', isDisabled: true}});
    await wrapper.find('textarea').setValue('b');
    expect(wrapper.emitted('update:value')).toBeUndefined();
    wrapper.unmount();
  });
});

describe('TextArea — 状态浮层', () => {
  it('statusVariant="tooltip"：可聚焦状态按钮 + 可见 tooltip', async () => {
    const wrapper = mount(TextArea, {
      attachTo: document.body,
      props: {
        label: 'Field',
        value: '',
        status: {type: 'error', message: 'Bad input'},
        statusVariant: 'tooltip',
      },
    });
    await flushPromises();
    const button = wrapper.find('.astryx-text-area__status-button');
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
    const wrapper = mount(TextArea, {
      attachTo: document.body,
      props: {
        label: 'Field',
        value: '',
        isDisabled: true,
        disabledMessage: 'Locked by admin',
      },
    });
    await flushPromises();
    const box = wrapper.find('.astryx-text-area');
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
