// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file CollapsibleGroup.test.ts
 * @output CollapsibleGroup 的 wrapper DOM / single & multiple 协调 / 受控 value /
 *   density / chevronPosition / xstyle 落点
 * @position 契约 §7；group 协调行为与 item 行 chrome 的集成断言。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Collapsible`
 */

import {describe, expect, it, vi} from 'vitest';
import {defineComponent, h, nextTick, ref, type Component} from 'vue';
import {mount} from '@vue/test-utils';

import Collapsible from './Collapsible.vue';
import CollapsibleGroup from './CollapsibleGroup.vue';

function mountGroup(
  groupProps: Record<string, unknown>,
  items: Array<Record<string, unknown>> = [
    {trigger: 'A', value: 'a'},
    {trigger: 'B', value: 'b'},
  ],
) {
  return mount(
    defineComponent({
      render: () =>
        h(CollapsibleGroup as Component, groupProps, {
          default: () =>
            items.map(item =>
              h(Collapsible as Component, {key: String(item.value), ...item}),
            ),
        }),
    }),
  );
}

describe('CollapsibleGroup — 协调行为', () => {
  it('single 模式：打开一项关闭其它，onChange 回传 string', async () => {
    const wrapper = mountGroup({type: 'single', defaultValue: 'a'});
    const buttons = wrapper.findAll('button.astryx-collapsible-trigger');
    expect(buttons[0]?.attributes('aria-expanded')).toBe('true');
    expect(buttons[1]?.attributes('aria-expanded')).toBe('false');

    await buttons[1]?.trigger('click');
    expect(buttons[0]?.attributes('aria-expanded')).toBe('false');
    expect(buttons[1]?.attributes('aria-expanded')).toBe('true');
    expect(wrapper.findComponent(CollapsibleGroup).emitted('change')?.[0]).toEqual(['b']);
  });

  it('single 模式关闭已开项：onChange 回传空串（官方 nextValues[0] ?? ""）', async () => {
    const wrapper = mountGroup({type: 'single', defaultValue: 'a'});
    await wrapper.findAll('button.astryx-collapsible-trigger')[0]?.trigger('click');
    expect(wrapper.findComponent(CollapsibleGroup).emitted('change')?.[0]).toEqual(['']);
  });

  it('multiple 模式：独立切换，onChange 回传 string[]', async () => {
    const wrapper = mountGroup({type: 'multiple', defaultValue: ['a']});
    const buttons = wrapper.findAll('button.astryx-collapsible-trigger');
    await buttons[1]?.trigger('click');
    expect(buttons[0]?.attributes('aria-expanded')).toBe('true');
    expect(buttons[1]?.attributes('aria-expanded')).toBe('true');
    expect(wrapper.findComponent(CollapsibleGroup).emitted('change')?.[0]).toEqual([['a', 'b']]);
  });

  it('onChange prop 与 @change 事件都收到通知', async () => {
    const onChange = vi.fn();
    const wrapper = mountGroup({type: 'single', onChange});
    await wrapper.findAll('button.astryx-collapsible-trigger')[1]?.trigger('click');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('b');
    expect(wrapper.findComponent(CollapsibleGroup).emitted('change')).toEqual([['b']]);
  });

  it('受控 value：items 跟随父级 value，点击只通知', async () => {
    const value = ref<string>('a');
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            CollapsibleGroup as Component,
            {type: 'single', value: value.value},
            {
              default: () => [
                h(Collapsible as Component, {trigger: 'A', value: 'a'}),
                h(Collapsible as Component, {trigger: 'B', value: 'b'}),
              ],
            },
          );
      },
    });
    const wrapper = mount(Host as Component);
    const buttons = wrapper.findAll('button.astryx-collapsible-trigger');
    await buttons[1]?.trigger('click');
    // 受控：group 不改自身状态，父级不改 value 时保持 a 开、b 关。
    expect(buttons[0]?.attributes('aria-expanded')).toBe('true');
    expect(buttons[1]?.attributes('aria-expanded')).toBe('false');

    value.value = 'b';
    await nextTick();
    expect(buttons[0]?.attributes('aria-expanded')).toBe('false');
    expect(buttons[1]?.attributes('aria-expanded')).toBe('true');
  });
});

describe('CollapsibleGroup — wrapper 与行 chrome', () => {
  it('hasDividers：wrapper + data-density + item data-divided / data-density', () => {
    const wrapper = mountGroup({hasDividers: true});
    const group = wrapper.get('.astryx-collapsible-group');
    expect(group.attributes('data-density')).toBe('balanced');

    const items = wrapper.findAll('.astryx-collapsible');
    expect(items[0]?.attributes('data-divided')).toBe('divided');
    expect(items[0]?.attributes('data-density')).toBe('balanced');
    expect(items[0]?.get('.astryx-collapsible-content').attributes('data-density')).toBe(
      'balanced',
    );
  });

  it('hasDividers + density=compact 透传到 wrapper / trigger / content', () => {
    const wrapper = mountGroup({hasDividers: true, density: 'compact'});
    expect(wrapper.get('.astryx-collapsible-group').attributes('data-density')).toBe('compact');
    expect(wrapper.get('button').attributes('data-density')).toBe('compact');
    expect(wrapper.get('.astryx-collapsible-content').attributes('data-density')).toBe('compact');
  });

  it('无 hasDividers 时不渲染 wrapper DOM', () => {
    const wrapper = mountGroup({});
    expect(wrapper.find('.astryx-collapsible-group').exists()).toBe(false);
  });

  it('chevronPosition 作为 item 默认值；item 自身覆盖优先', () => {
    const wrapper = mountGroup({hasDividers: true, chevronPosition: 'start'}, [
      {trigger: 'A', value: 'a'},
      {trigger: 'B', value: 'b', chevronPosition: 'end'},
    ]);
    const buttons = wrapper.findAll('button.astryx-collapsible-trigger');
    expect(buttons[0]?.attributes('data-chevron-position')).toBe('start');
    expect(buttons[1]?.attributes('data-chevron-position')).toBe('end');
  });

  it('xstyle / class 只在 wrapper 模式落到 wrapper', () => {
    const wrapper = mountGroup(
      {hasDividers: true, xstyle: {marginTop: '4px'}, class: 'custom-group'},
      [{trigger: 'A', value: 'a'}],
    );
    const group = wrapper.get('.astryx-collapsible-group');
    expect(group.classes()).toContain('custom-group');
    expect((group.element as HTMLElement).style.marginTop).toBe('4px');
  });
});
