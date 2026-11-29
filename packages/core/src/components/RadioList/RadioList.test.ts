// Copyright (c) Meta Platforms, Inc. and affiliates.
// RadioList / RadioListItem 测试：SSR 结构 / data-* 反射 / aria 连线 / 键盘
// （无选中组的 Tab 入口修正与 Tab 离开整组）/ 行点击委托 / 受控绑定。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createSSRApp, defineComponent, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {enableAutoUnmount, mount} from '@vue/test-utils';
import RadioList from './RadioList.vue';
import RadioListItem from './RadioListItem.vue';

// 行点击委托走原生 click → radio 激活行为；只有挂载到 document 上（isConnected）
// jsdom 才会运行激活后的 change（真实使用同样在 document 内）。
enableAutoUnmount(afterEach);

async function render(
  props: Record<string, unknown> = {},
  children: unknown = undefined,
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      children === undefined
        ? h(RadioList as Component, {label: 'Plan', value: '', ...props})
        : h(RadioList as Component, {label: 'Plan', value: '', ...props}, {
            default: () => children,
          }),
  });
  return renderToString(app);
}

function mountList(
  props: Record<string, unknown> = {},
  items: Array<Record<string, unknown>> = [{label: 'Email', value: 'email'}, {label: 'SMS', value: 'sms'}],
) {
  return mount(RadioList as Component, {
    attachTo: document.body,
    props: {label: 'Plan', value: '', ...props},
    slots: {
      default: () =>
        items.map(item => h(RadioListItem as Component, {key: String(item.value), ...item})),
    },
  });
}

describe('RadioList', () => {
  it('SSR renders the field wrapper, group label and radiogroup', async () => {
    const html = await render();
    expect(html).toContain('class="astryx-field');
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('class="astryx-radio-list"');
    expect(html).toContain('data-orientation="vertical"');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('astryx-field-label');
    // aria-labelledby 指向存在的标签 id
    const labelledBy = html.match(/aria-labelledby="([^"]+)"/)?.[1];
    expect(labelledBy).toBeTruthy();
    expect(html).toContain(`id="${labelledBy}"`);
  });

  it('reflects orientation and size', async () => {
    const horizontal = await render({orientation: 'horizontal', size: 'sm'});
    expect(horizontal).toContain('data-orientation="horizontal"');
    expect(horizontal).toContain('data-size="sm"');
  });

  it('isDisabled announces the group and keeps radios' , async () => {
    const html = await render({isDisabled: true});
    expect(html).toContain('aria-disabled="true"');
  });

  it('isRequired adds aria-required', async () => {
    const html = await render({isRequired: true});
    expect(html).toContain('aria-required="true"');
    expect(html).toContain('Required');
  });

  it('error status adds aria-invalid and links the description', async () => {
    const html = await render({status: {type: 'error', message: 'Pick one'}});
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('astryx-field-status');
    const describedBy = html.match(/aria-describedby="([^"]+)"/)?.[1];
    expect(describedBy).toBeTruthy();
    expect(html).toContain(`id="${describedBy}"`);
  });

  it('width reflects as an inline CSS variable on the field root', async () => {
    const html = await render({width: 240});
    expect(html).toContain('--astryx-field-width:240px');
  });

  it('renders slot children inside the radiogroup', async () => {
    const html = await render({}, 'Option');
    expect(html).toContain('Option');
  });

  it('renders radios with a shared name, checked state and label wiring', async () => {
    const wrapper = mountList({value: 'sms'});
    const radios = wrapper.findAll('input[type="radio"]');
    expect(radios).toHaveLength(2);
    const names = new Set(radios.map(radio => radio.attributes('name')));
    expect(names.size).toBe(1);
    expect((radios[1]?.element as HTMLInputElement).checked).toBe(true);
    const labelledBy = radios[0]?.attributes('aria-labelledby');
    expect(labelledBy).toBeTruthy();
    expect(wrapper.html()).toContain(`id="${labelledBy}"`);
  });

  it('row click delegates to the radio and reports the value', async () => {
    const onChange = vi.fn();
    const wrapper = mountList({onChange});
    const rows = wrapper.findAll('.astryx-radio-list-item');
    await rows[0]?.trigger('click');
    expect(onChange).toHaveBeenCalledWith('email');
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['email']);
  });

  it('a disabled item keeps the native disabled attribute and does not toggle', async () => {
    const onChange = vi.fn();
    const wrapper = mountList({onChange}, [
      {label: 'Email', value: 'email', isDisabled: true},
      {label: 'SMS', value: 'sms'},
    ]);
    const radios = wrapper.findAll('input[type="radio"]');
    expect(radios[0]?.attributes('disabled')).toBeDefined();
    await wrapper.findAll('.astryx-radio-list-item')[0]?.trigger('click');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('renders a disabled reason connection when group has disabledMessage', async () => {
    const wrapper = mountList({isDisabled: true, disabledMessage: 'Managed by admin'});
    const radio = wrapper.find('input[type="radio"]');
    expect(radio.attributes('aria-disabled')).toBe('true');
    expect(radio.attributes('form')).toBeDefined();
    // 组的禁用原因 tooltip 只做 aria 连线（关闭态不渲染表面）：组与每个 radio
    // 的 aria-describedby 都指向同一个 reason id（官方 FR1/FR5）。
    const group = wrapper.find('[role="radiogroup"]');
    const reasonId = group.attributes('aria-describedby');
    expect(reasonId).toBeTruthy();
    expect(radio.attributes('aria-describedby')).toContain(reasonId!);
  });

  it('labelTooltip → 真实 InfoTip（可访问名 About {label}）', async () => {
    const wrapper = mountList({labelTooltip: 'Choose how we contact you'});
    const button = wrapper.find('.astryx-info-tip__trigger');
    expect(button.exists()).toBe(true);
    expect(button.attributes('aria-label')).toBe('About Plan');
  });

  it('Tab entry with no selection normalizes a mid-group focus to the first enabled radio', async () => {
    const wrapper = mount(RadioList as Component, {
      attachTo: document.body,
      props: {label: 'Plan', value: ''},
      slots: {
        default: () =>
          [
            {label: 'Email', value: 'email'},
            {label: 'SMS', value: 'sms'},
            {label: 'Push', value: 'push'},
          ].map(item => h(RadioListItem as Component, {key: String(item.value), ...item})),
      },
    });
    const radios = wrapper.findAll('input[type="radio"]');
    (radios[1]?.element as HTMLInputElement).focus();
    await nextTick();
    expect(document.activeElement).toBe(radios[0]?.element);
    wrapper.unmount();
  });

  it('Tab key temporarily removes sibling radios from the tab order', async () => {
    const wrapper = mountList({value: ''});
    const radios = wrapper.findAll('input[type="radio"]');
    const first = radios[0]?.element as HTMLInputElement;
    first.focus();
    await radios[0]?.trigger('keydown', {key: 'Tab'});
    expect(radios[1]?.attributes('tabindex')).toBe('-1');
    await new Promise(resolve => setTimeout(resolve, 5));
    expect(radios[1]?.attributes('tabindex')).toBeUndefined();
  });

  it('supports v-model:value', async () => {
    const Host = defineComponent({
      components: {RadioList, RadioListItem},
      data: () => ({selected: ''}),
      template: `<RadioList label="Plan" :value="selected" @update:value="selected = $event">
        <RadioListItem label="Email" value="email" />
        <RadioListItem label="SMS" value="sms" />
      </RadioList>`,
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await wrapper.findAll('.astryx-radio-list-item')[1]?.trigger('click');
    expect((wrapper.vm as unknown as {selected: string}).selected).toBe('sms');
  });
});

describe('RadioListItem', () => {
  it('keeps the upstream cellWithoutLayer press matrix explicit', () => {
    const source = readFileSync(
      join(process.cwd(), 'packages/core/src/components/RadioList/RadioList.vue'),
      'utf8',
    );
    // RadioListItem.tsx: 行不是合成层按压表面。background-image 永远 none；
    // ::before 不生成；但 coarse 下保留 pressRelease，因为圆圈 image 仍读强度。
    expect(source).toContain('background-image: none;');
    expect(source).toContain('isolation: auto;');
    expect(source).toContain('content: none;');
    expect(source).toContain(
      "[data-astryx-press='fading'] {\n      animation-name: astryx-item-press-release;",
    );
    expect(source).toContain('--_radio-row-press: var(--color-overlay-pressed);');
  });

  it('throws when used outside RadioList', () => {
    expect(() => mount(RadioListItem as Component, {props: {label: 'X', value: 'x'}})).toThrow(
      /must be used within an RadioList/,
    );
  });

  it('renders the radio indicator and reflects size/selected', async () => {
    const wrapper = mountList({value: 'email'});
    const first = wrapper.find('.astryx-radio-list-item');
    expect(first.classes()).toContain('astryx-item');
    expect(first.classes()).toContain('astryx-radio-list-item');
    expect(first.attributes('data-size')).toBe('md');
    expect(first.attributes('data-selected')).toBe('selected');
    expect(first.find('.astryx-radio-indicator').attributes('data-checked')).toBe('checked');
    expect(first.find('.astryx-radio-indicator-dot').exists()).toBe(true);
    expect(first.attributes('data-pressable-container')).toBe('true');
  });

  it('links a description through aria-describedby', async () => {
    const wrapper = mountList({}, [
      {label: 'Email', value: 'email', description: 'Daily digest'},
    ]);
    const radio = wrapper.find('input[type="radio"]');
    const describedBy = radio.attributes('aria-describedby');
    expect(describedBy).toBeTruthy();
    expect(wrapper.html()).toContain(`id="${describedBy}"`);
    expect(wrapper.html()).toContain('Daily digest');
  });

  it('renders endContent after the label content', async () => {
    const wrapper = mountList({}, [{label: 'Email', value: 'email', endContent: 'NEW'}]);
    const html = wrapper.html();
    expect(html).toContain('NEW');
    expect(html.indexOf('Email')).toBeLessThan(html.indexOf('NEW'));
  });

  it('composes Item for the row layout (no duplicated inline row markup)', async () => {
    const wrapper = mountList({}, [
      {label: 'Email', value: 'email', description: 'Daily digest'},
    ]);
    const row = wrapper.find('.astryx-radio-list-item');
    expect(row.classes()).toContain('astryx-item');
    // Item 的行结构：startContent 槽（radio 圆圈）→ 标签/描述列
    const children = Array.from(row.element.children);
    expect(children[0]?.classList.contains('astryx-item__start')).toBe(true);
    expect(children[1]?.classList.contains('astryx-item__content')).toBe(true);
    // 委托行不渲染第二个 tab 停点（无隐形 button/anchor）
    expect(row.find('button').exists()).toBe(false);
    expect(row.find('a').exists()).toBe(false);
    // radio 是行内唯一 tab stop
    expect(row.findAll('input[type="radio"]')).toHaveLength(1);
  });

  it('renders the radio visual through components/Indicator (no inline replica)', async () => {
    const wrapper = mountList({value: 'email'});
    const indicator = wrapper.find('.astryx-radio-indicator');
    expect(indicator.exists()).toBe(true);
    expect(indicator.attributes('aria-hidden')).toBe('true');
    expect(indicator.attributes('data-size')).toBe('md');
    expect(indicator.find('.astryx-radio-indicator-dot').exists()).toBe(true);
    // 官方 useIndicatorFocusRing 的等价物由宿主画焦点环（本目录保留规则）
  });

  it('wires the indicatorScope hover marker to the Item row after mount', async () => {
    const wrapper = mountList({value: ''});
    await nextTick();
    const row = wrapper.find('.astryx-radio-list-item');
    expect(row.attributes('data-astryx-indicator-scope')).toBe('');
  });

  it('useIndicatorFocusRing：聚焦时把标准焦点环画在指示器自身元素上，失焦清空', async () => {
    // jsdom 不实现 :focus-visible；为验证环绘制，临时让 matches 认为可见。
    const originalMatches = Element.prototype.matches;
    Element.prototype.matches = function (this: Element, selector: string) {
      if (selector === ':focus-visible') return true;
      return originalMatches.call(this, selector);
    };
    try {
      const wrapper = mountList({value: ''});
      await nextTick();
      const radio = wrapper.find('input[type="radio"]').element;
      const indicator = wrapper
        .find('.astryx-radio-list-item__indicator-slot')
        .element.firstElementChild as HTMLElement;
      expect(indicator).not.toBeNull();
      radio.dispatchEvent(new FocusEvent('focusin', {bubbles: true}));
      await nextTick();
      expect(indicator.style.outlineWidth).toBe('var(--focus-outline-width)');
      expect(indicator.style.outlineStyle).toBe('var(--focus-outline-style)');
      radio.dispatchEvent(new FocusEvent('focusout', {bubbles: true}));
      await nextTick();
      expect(indicator.style.outlineWidth).toBe('');
    } finally {
      Element.prototype.matches = originalMatches;
    }
  });
});
