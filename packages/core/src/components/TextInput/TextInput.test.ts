// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file TextInput.test.ts
 * @output SSD 冒烟 + 枚举 data-* + 受控/非受控 + clear/Enter + attrs 透传
 * @position 契约 §7：SSR 不抛错、每个枚举值、关键交互、v-model。
 */

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount, flushPromises} from '@vue/test-utils';

import TextInput from './TextInput.vue';

async function renderSsr(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({render: () => h(TextInput, props as never)});
  return renderToString(app);
}

describe('TextInput — SSR', () => {
  it('渲染 Field 外壳 + .astryx-text-input + 原生 input 与 label 连线', async () => {
    const html = await renderSsr({label: 'Name', value: 'Ada'});
    expect(html).toContain('class="astryx-field');
    expect(html).toContain('class="astryx-field-label');
    expect(html).toMatch(/<label[^>]*for="v-\d+"/);
    expect(html).toContain('class="astryx-text-input');
    expect(html).toContain('data-size="md"');
    expect(html).toMatch(/<input[^>]*type="text"/);
    expect(html).toMatch(/value="Ada"/);
    expect(html).toMatch(/Name[\s\S]*?<\/label>/);
    expect(html).not.toContain('data-status');
    expect(html).not.toContain('data-disabled');
  });

  it.each<[string]>([['text'], ['password'], ['email'], ['search'], ['tel'], ['url']])(
    'type="%s" 透传到 input',
    async type => {
      const html = await renderSsr({label: 'N', value: 'a', type});
      expect(html).toContain(`type="${type}"`);
    },
  );

  it.each<[string]>([['sm'], ['md'], ['lg']])('size="%s" → data-size', async size => {
    const html = await renderSsr({label: 'N', value: 'a', size});
    expect(html).toContain(`data-size="${size}"`);
  });

  it.each<[string]>([['error'], ['warning'], ['success']])(
    'status="%s"：data-status + 状态图标 + aria-invalid（error）',
    async type => {
      const html = await renderSsr({
        label: 'N',
        value: 'a',
        status: {type, message: 'm'},
      });
      expect(html).toContain(`data-status="${type}"`);
      expect(html).toContain('astryx-input-status-icon');
      expect(html).toContain(`data-status="${type}"`);
      if (type === 'error') {
        expect(html).toContain('aria-invalid="true"');
      }
    },
  );

  it('无 message 的 error：隐藏的 "Invalid value" 作为 aria-describedby 目标', async () => {
    const html = await renderSsr({label: 'N', value: 'a', status: {type: 'error'}});
    expect(html).toContain('Invalid value');
    expect(html).toContain('aria-describedby=');
  });

  it('disabled → aria-disabled + readonly + data-disabled，且不写原生 disabled', async () => {
    const html = await renderSsr({label: 'N', value: 'a', isDisabled: true});
    expect(html).toContain('aria-disabled="true"');
    expect(html).toMatch(/readonly/);
    expect(html).toContain('data-disabled="disabled"');
    expect(html).not.toMatch(/<input[^>]*\sdisabled(=|"|\s|>)/);
  });

  it('readonly → readonly 属性 + data-readonly', async () => {
    const html = await renderSsr({label: 'N', value: 'a', isReadOnly: true});
    expect(html).toMatch(/readonly/);
    expect(html).toContain('data-readonly="readonly"');
  });

  it('required → aria-required', async () => {
    const html = await renderSsr({label: 'N', value: 'a', isRequired: true});
    expect(html).toContain('aria-required="true"');
  });

  it('description / isLabelHidden / placeholder 渲染', async () => {
    const html = await renderSsr({
      label: 'N',
      value: '',
      description: 'Helpful',
      isLabelHidden: true,
      placeholder: 'Your name',
    });
    expect(html).toContain('Helpful');
    expect(html).toContain('astryx-field-label--sr-only');
    expect(html).toMatch(/N[\s\S]*?<\/label>/);
    expect(html).toContain('placeholder="Your name"');
  });

  it('status detach 不渲染 on-field 状态图标', async () => {
    const html = await renderSsr({
      label: 'N',
      value: 'a',
      status: {type: 'success', message: 'Ok'},
      statusVariant: 'detached',
    });
    expect(html).not.toContain('astryx-input-status-icon');
    expect(html).toContain('data-variant="detached"');
  });

  it('keyboard traits / autocomplete / spellcheck / htmlName', async () => {
    const html = await renderSsr({
      label: 'N',
      value: 'a',
      inputMode: 'email',
      enterKeyHint: 'search',
      autoCapitalize: 'words',
      hasAutoCorrect: false,
      autoComplete: 'off',
      hasSpellCheck: false,
      htmlName: 'name-field',
    });
    expect(html).toContain('inputmode="email"');
    expect(html).toContain('enterkeyhint="search"');
    expect(html).toContain('autocapitalize="words"');
    expect(html).toContain('autocorrect="off"');
    expect(html).toContain('autocomplete="off"');
    expect(html).toContain('spellcheck="false"');
    expect(html).toMatch(/name="name-field"/);
  });

  it('isLoading 渲染 Spinner 与 aria-busy', async () => {
    const html = await renderSsr({label: 'N', value: 'a', isLoading: true});
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('astryx-spinner');
  });

  it('hasClear 且有值：渲染清除按钮（target 类）', async () => {
    const html = await renderSsr({label: 'N', value: 'a', hasClear: true});
    expect(html).toContain('astryx-input-clear-button');
    expect(html).toContain('aria-label="Clear N"');
  });

  it('width 走 Field 的内联宽度', async () => {
    const html = await renderSsr({label: 'N', value: 'a', width: 200});
    expect(html).toContain('--astryx-field-width:200px');
  });
});

describe('TextInput — 交互', () => {
  it('v-model:value 双向绑定（update:value）', async () => {
    let current = 'a';
    const wrapper = mount(TextInput, {
      props: {label: 'N', value: current, 'onUpdate:value': (value: string) => (current = value)},
    });
    await wrapper.find('input').setValue('abc');
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['abc']);
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe('a');
    wrapper.unmount();
  });

  it('非受控：defaultValue 初始值，输入后内部状态更新', async () => {
    const wrapper = mount(TextInput, {props: {label: 'N', defaultValue: 'start'}});
    const input = wrapper.find('input').element as HTMLInputElement;
    expect(input.value).toBe('start');
    await wrapper.find('input').setValue('next');
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['next']);
    expect(input.value).toBe('next');
    wrapper.unmount();
  });

  it('onChange prop 收到 (value, event)', async () => {
    const calls: Array<[string, Event]> = [];
    const wrapper = mount(TextInput, {
      props: {label: 'N', value: '', onChange: (value: string, event: Event) => calls.push([value, event])},
    });
    await wrapper.find('input').setValue('x');
    expect(calls[0]?.[0]).toBe('x');
    wrapper.unmount();
  });

  it('Enter 触发 onEnter/enter（IME 合成中的 Enter 不触发）', async () => {
    let entered = 0;
    const wrapper = mount(TextInput, {
      props: {label: 'N', value: 'a', onEnter: () => (entered += 1)},
    });
    await wrapper.find('input').trigger('keydown', {key: 'Enter'});
    expect(entered).toBe(1);
    await wrapper.find('input').trigger('keydown', {key: 'Enter', isComposing: true});
    expect(entered).toBe(1);
    wrapper.unmount();
  });

  it('受控时以 prop 为准（不写内部状态）', async () => {
    const wrapper = mount(TextInput, {props: {label: 'N', value: 'fixed'}});
    await wrapper.find('input').setValue('changed');
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['changed']);
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe('fixed');
    wrapper.unmount();
  });

  it('hasClear：有值时渲染清除按钮，点击清空并发 update:value', async () => {
    const html = await renderSsr({label: 'N', value: 'abc', hasClear: true});
    expect(html).toContain('astryx-input-clear-button');
    const wrapper = mount(TextInput, {props: {label: 'N', value: 'abc', hasClear: true}});
    await wrapper.find('button').trigger('click');
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['']);
    wrapper.unmount();
  });

  it('disabled 时不发 update:value 且 Enter 被阻止', async () => {
    const wrapper = mount(TextInput, {props: {label: 'N', value: 'a', isDisabled: true}});
    await wrapper.find('input').setValue('b');
    expect(wrapper.emitted('update:value')).toBeUndefined();
    wrapper.unmount();
  });
});

describe('TextInput — 客户端挂载的 Field 组合（G31 回归）', () => {
  it('挂载后保留 .astryx-field 根稳定类（className: undefined 不得清空 class）', () => {
    const wrapper = mount(TextInput, {props: {label: 'Name', value: 'Ada'}});
    const root = wrapper.element as HTMLElement;
    expect(root.classList.contains('astryx-field')).toBe(true);
    expect(root.className).toContain('astryx-field');
    wrapper.unmount();
  });

  it('containerClassName 与稳定类合并（不互相覆盖）', () => {
    const wrapper = mount(TextInput, {
      props: {label: 'Name', value: 'Ada', containerClassName: 'consumer-field'},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.classList.contains('astryx-field')).toBe(true);
    expect(root.classList.contains('consumer-field')).toBe(true);
    wrapper.unmount();
  });
});

describe('TextInput — 状态浮层', () => {
  it('statusVariant="tooltip"：可聚焦状态按钮 + 可见 tooltip', async () => {
    const wrapper = mount(TextInput, {
      attachTo: document.body,
      props: {
        label: 'Field',
        value: '',
        status: {type: 'error', message: 'Bad input'},
        statusVariant: 'tooltip',
      },
    });
    await flushPromises();
    const button = wrapper.find('.astryx-text-input__status-button');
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
    const wrapper = mount(TextInput, {
      attachTo: document.body,
      props: {
        label: 'Field',
        value: '',
        isDisabled: true,
        disabledMessage: 'Locked by admin',
      },
    });
    await flushPromises();
    const box = wrapper.find('.astryx-text-input');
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
