// Copyright (c) Meta Platforms, Inc. and affiliates.
// CheckboxList / CheckboxListItem 测试：SSR 结构 / data-* 反射 / aria 连线 /
// collection 与 standalone 模式 / required group / changeAction pending / v-model。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {enableAutoUnmount, mount} from '@vue/test-utils';
import CheckboxList from './CheckboxList.vue';
import CheckboxListItem from './CheckboxListItem.vue';

// 行点击委托走原生 click → input/change 激活行为；只有挂载到 document 上
// （isConnected）jsdom 才会运行激活后的 input/change（真实使用同样在 document 内）。
enableAutoUnmount(afterEach);

async function render(
  props: Record<string, unknown> = {},
  children: unknown = undefined,
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      children === undefined
        ? h(CheckboxList as Component, {label: 'Notifications', ...props})
        : h(CheckboxList as Component, {label: 'Notifications', ...props}, {
            default: () => children,
          }),
  });
  return renderToString(app);
}

function mountList(
  props: Record<string, unknown> = {},
  items: Array<Record<string, unknown>> = [
    {label: 'Email', value: 'email'},
    {label: 'SMS', value: 'sms'},
  ],
) {
  return mount(CheckboxList as Component, {
    attachTo: document.body,
    props: {label: 'Notifications', ...props},
    slots: {
      default: () =>
        items.map(item =>
          h(CheckboxListItem as Component, {key: String(item.value), ...item}),
        ),
    },
  });
}

describe('CheckboxList', () => {
  it('SSR renders the field wrapper, group label, group and list', async () => {
    const html = await render();
    expect(html).toContain('class="astryx-field');
    expect(html).toContain('astryx-checkbox-list');
    expect(html).toContain('role="group"');
    expect(html).toContain('role="list"');
    expect(html).toContain('class="astryx-list"');
    expect(html).toContain('data-density="balanced"');
    expect(html).toContain('data-list-style="none"');
    const labelledBy = html.match(/aria-labelledby="([^"]+)"/)?.[1];
    expect(labelledBy).toBeTruthy();
    expect(html).toContain(`id="${labelledBy}"`);
  });

  it('reflects density and keeps the list markup', async () => {
    const html = await render({density: 'compact'});
    expect(html).toContain('data-density="compact"');
  });

  it('isDisabled announces the group', async () => {
    const html = await render({isDisabled: true});
    expect(html).toContain('aria-disabled="true"');
  });

  it('isRequired shows the marker and links aria-describedby for status', async () => {
    const required = await render({isRequired: true});
    expect(required).toContain('Required');
    const errored = await render({status: {type: 'error', message: 'Choose one'}});
    expect(errored).toContain('astryx-field-status');
    expect(errored).toContain('data-type="error"');
    const describedBy = errored.match(/aria-describedby="([^"]+)"/)?.[1];
    expect(describedBy).toBeTruthy();
    expect(errored).toContain(`id="${describedBy}"`);
  });

  it('width reflects as an inline CSS variable on the field root', async () => {
    const html = await render({width: 240});
    expect(html).toContain('--astryx-field-width:240px');
  });

  it('renders slot children inside the list', async () => {
    const html = await render({}, 'Raw child');
    expect(html).toContain('Raw child');
  });

  it('collection mode reflects the value array and toggles on click', async () => {
    const onChange = vi.fn();
    const wrapper = mountList({value: ['email'], onChange});
    const inputs = wrapper.findAll('input[type="checkbox"]');
    expect((inputs[0]?.element as HTMLInputElement).checked).toBe(true);
    expect((inputs[1]?.element as HTMLInputElement).checked).toBe(false);
    await wrapper.findAll('.astryx-list-item')[1]?.trigger('click');
    expect(onChange).toHaveBeenCalledWith(['email', 'sms']);
    expect(wrapper.emitted('update:value')?.[0]).toEqual([['email', 'sms']]);
  });

  it('standalone mode uses isChecked / onCheck', async () => {
    const onCheck = vi.fn();
    const wrapper = mountList({}, [
      {label: 'Accept', value: 'a', isChecked: true, onCheck},
    ]);
    const input = wrapper.find('input[type="checkbox"]');
    expect((input.element as HTMLInputElement).checked).toBe(true);
    await wrapper.find('.astryx-list-item').trigger('click');
    expect(onCheck).toHaveBeenCalledWith(false);
  });

  it('required group puts native required on the first enabled unchecked box', async () => {
    const Host = defineComponent({
      components: {CheckboxList, CheckboxListItem},
      data: () => ({selected: [] as string[]}),
      template: `<CheckboxList label="Notifications" is-required :value="selected" @update:value="selected = $event">
        <CheckboxListItem label="Email" value="email" />
        <CheckboxListItem label="SMS" value="sms" />
      </CheckboxList>`,
    });
    const wrapper = mount(Host, {attachTo: document.body});
    const inputs = wrapper.findAll('input[type="checkbox"]');
    expect((inputs[0]?.element as HTMLInputElement).required).toBe(true);
    expect((inputs[1]?.element as HTMLInputElement).required).toBe(false);
    await wrapper.findAll('.astryx-list-item')[1]?.trigger('click');
    await nextTick();
    const after = wrapper.findAll('input[type="checkbox"]');
    expect((after[0]?.element as HTMLInputElement).required).toBe(false);
    expect((after[1]?.element as HTMLInputElement).required).toBe(false);
  });

  it('disabled group disables items through aria-disabled and blocks toggling', async () => {
    const onChange = vi.fn();
    const wrapper = mountList({value: [], isDisabled: true, onChange});
    const input = wrapper.find('input[type="checkbox"]');
    expect(input.attributes('aria-disabled')).toBe('true');
    expect(input.attributes('form')).toBeDefined();
    await wrapper.find('.astryx-list-item').trigger('click');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('changeAction shows a busy item and blocks retry while pending', async () => {
    let resolveAction: () => void = () => {};
    const changeAction = vi.fn(
      () =>
        new Promise<void>(resolve => {
          resolveAction = resolve;
        }),
    );
    const wrapper = mountList({value: [], changeAction});
    await wrapper.findAll('.astryx-list-item')[0]?.trigger('click');
    await nextTick();
    expect(wrapper.findAll('.astryx-list-item')[0]?.attributes('aria-busy')).toBe(
      'true',
    );
    expect(wrapper.html()).toContain('astryx-spinner');
    resolveAction();
    await vi.waitFor(() => {
      expect(
        wrapper.findAll('.astryx-list-item')[0]?.attributes('aria-busy'),
      ).toBeUndefined();
    });
  });

  it('supports v-model:value', async () => {
    const Host = defineComponent({
      components: {CheckboxList, CheckboxListItem},
      data: () => ({selected: [] as string[]}),
      template: `<CheckboxList label="Notifications" :value="selected" @update:value="selected = $event">
        <CheckboxListItem label="Email" value="email" />
        <CheckboxListItem label="SMS" value="sms" />
      </CheckboxList>`,
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await wrapper.findAll('.astryx-list-item')[0]?.trigger('click');
    expect((wrapper.vm as unknown as {selected: string[]}).selected).toEqual([
      'email',
    ]);
  });
});

describe('CheckboxListItem', () => {
  it('throws in collection mode without a value', async () => {
    const app = createSSRApp({
      render: () =>
        h(CheckboxList as Component, {label: 'L', value: []}, {
          default: () => h(CheckboxListItem as Component, {label: 'No value'}),
        }),
    });
    await expect(renderToString(app)).rejects.toThrow(
      /requires a `value` prop/,
    );
  });

  it('renders the row, indicator and label wiring', async () => {
    const wrapper = mountList({value: ['email']});
    const first = wrapper.find('.astryx-list-item');
    expect(first.classes()).toContain('astryx-item');
    expect(first.attributes('data-density')).toBe('balanced');
    expect(first.attributes('data-align')).toBe('center');
    expect(first.attributes('data-selected')).toBe('selected');
    expect(first.attributes('data-pressable-container')).toBe('true');
    expect(first.find('.astryx-checkbox-indicator').attributes('data-checked')).toBe(
      'checked',
    );
  });

  it('labels the checkbox from the visible label and links the description', async () => {
    const wrapper = mountList({value: []}, [
      {label: 'Email', value: 'email', description: 'Daily digest'},
    ]);
    const radio = wrapper.find('input[type="checkbox"]');
    const describedBy = radio.attributes('aria-describedby');
    expect(describedBy).toBeTruthy();
    expect(wrapper.html()).toContain(`id="${describedBy}"`);
    expect(wrapper.html()).toContain('Daily digest');
    // 列表项里的 checkbox 标签是视觉隐藏的，可见文本由行的标签列渲染
    expect(wrapper.html()).toContain('astryx-checkbox-input');
  });

  it('renders endContent after the label', async () => {
    const wrapper = mountList({value: []}, [
      {label: 'Email', value: 'email', endContent: 'NEW'},
    ]);
    const html = wrapper.html();
    expect(html.indexOf('Email')).toBeLessThan(html.indexOf('NEW'));
  });

  it('isLoading marks the row busy and shows a spinner', async () => {
    const wrapper = mountList({value: []}, [
      {label: 'Email', value: 'email', isLoading: true},
    ]);
    expect(wrapper.find('.astryx-list-item').attributes('aria-busy')).toBe('true');
    expect(wrapper.html()).toContain('astryx-spinner');
  });

  it('align first-line reflects as data-align', async () => {
    const wrapper = mountList({value: []}, [
      {label: 'Email', value: 'email', align: 'first-line'},
    ]);
    expect(wrapper.find('.astryx-list-item').attributes('data-align')).toBe(
      'first-line',
    );
  });

  it('row click focuses the checkbox control', async () => {
    const wrapper = mount(
      CheckboxList as Component,
      {
        attachTo: document.body,
        props: {label: 'L', value: []},
        slots: {
          default: () =>
            h(CheckboxListItem as Component, {label: 'Email', value: 'email'}),
        },
      },
    );
    await wrapper.find('.astryx-list-item').trigger('click');
    expect(document.activeElement).toBe(wrapper.find('input[type="checkbox"]').element);
    wrapper.unmount();
  });

  it('composes Item for the row layout (no duplicated inline row markup)', async () => {
    const wrapper = mountList({value: []}, [
      {label: 'Email', value: 'email', description: 'Daily digest'},
    ]);
    const row = wrapper.find('.astryx-list-item');
    expect(row.classes()).toContain('astryx-item');
    // Item 的行结构：startContent 槽 → 标签/描述列 →（可选）endContent 槽
    const children = Array.from(row.element.children);
    expect(children[0]?.classList.contains('astryx-item__start')).toBe(true);
    expect(children[1]?.classList.contains('astryx-item__content')).toBe(true);
    // 字符串 label 由 Item 处理单行截断（官方 ListItem → Item 行为）
    expect(row.find('.astryx-item__label').classes()).toContain(
      'astryx-item__label--truncate',
    );
    // 委托行不渲染第二个 tab 停点（无隐形 button/anchor）
    expect(row.find('button').exists()).toBe(false);
    expect(row.find('a').exists()).toBe(false);
  });

  it('fires the consumer onClick once through row-click delegation', async () => {
    const onClick = vi.fn();
    const wrapper = mountList({value: []}, [
      {label: 'Email', value: 'email', onClick},
    ]);
    await wrapper.find('.astryx-list-item').trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
