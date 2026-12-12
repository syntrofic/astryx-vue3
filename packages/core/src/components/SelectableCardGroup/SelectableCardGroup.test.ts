import {mount} from '@vue/test-utils';
import {h, nextTick} from 'vue';
import {describe, expect, it, vi} from 'vitest';
import {SelectableCard} from '../SelectableCard';
import {SelectableCardGroup, SelectableCardGroupItem} from './index';

describe('SelectableCardGroup', () => {
  it('lets a direct child select by value and submits exactly one value', async () => {
    const onChange = vi.fn();
    const group = mount(SelectableCardGroup, {
      props: {label: 'Plan', htmlName: 'plan', value: 'basic', onChange},
      slots: {default: () => ['basic', 'pro'].map(value => h(SelectableCard, {value, label: value}))},
    });
    expect(group.get('[role="radiogroup"]').attributes('data-type')).toBe('single');
    expect(group.get('input[type="hidden"]').attributes()).toMatchObject({name: 'plan', value: 'basic'});
    const radios = group.findAll<HTMLInputElement>('input[type="radio"]');
    expect(radios.map(radio => radio.element.checked)).toEqual([true, false]);
    await radios[1]!.trigger('keydown', {key: 'Tab'});
    expect(radios[0]!.element.tabIndex).toBe(-1);
    await radios[1]!.trigger('focusout');
    expect(radios[0]!.element.tabIndex).toBe(0);
    await radios[1]!.trigger('keydown', {key: 'Enter'});
    expect(onChange).toHaveBeenCalledWith('pro');
    await group.setProps({value: 'pro'});
    expect(group.findAll('input[type="hidden"]').map(el => el.attributes('value'))).toEqual(['pro']);
    await group.setProps({isDisabled: true});
    expect(group.find('input[type="hidden"]').exists()).toBe(false);
    expect(radios[1]!.attributes('aria-disabled')).toBe('true');
    group.unmount();
  });

  it('clears only on repeated click or Space in singleClearable mode', async () => {
    const onChange = vi.fn();
    const group = mount(SelectableCardGroup, {
      props: {label: 'Plan', type: 'singleClearable', value: 'pro', onChange},
      slots: {default: () => ['pro', 'basic'].map(value => h(SelectableCard, {value, label: value}))},
    });
    const input = group.get<HTMLInputElement>('input[type="radio"]');
    await input.trigger('keydown', {key: 'Enter'});
    expect(onChange).not.toHaveBeenCalled();
    await input.trigger('keydown', {key: ' '});
    expect(onChange.mock.calls).toEqual([[null]]);
    await group.setProps({value: null});
    expect(input.element.checked).toBe(false);
    expect(group.findAll<HTMLInputElement>('input[type="radio"]').map(r => r.element.tabIndex)).toEqual([0, -1]);
    group.unmount();
  });

  it('accepts multiple and the previous Lab selectionMode and item API', async () => {
    for (const mode of [{type: 'multiple'}, {selectionMode: 'multiple'}] as const) {
      const onChange = vi.fn();
      // JSDOM dispatches change on native checkbox activation only while connected.
      const group = mount(SelectableCardGroup, {
        attachTo: document.body,
        props: {label: 'Plan', value: ['a'], onChange, ...mode},
        slots: {default: () => h(SelectableCardGroupItem, {label: 'More', value: 'b'})},
      });
      group.get<HTMLInputElement>('input[type="checkbox"]').element.click();
      await nextTick();
      expect(onChange.mock.calls).toEqual([[['a', 'b']]]);
      group.unmount();
    }
  });

  it('disables a membership card rendered outside of its group', () => {
    const card = mount(SelectableCard, {props: {label: 'Plan', value: 'a'}});
    expect(card.get('input').attributes('aria-disabled')).toBe('true');
    card.unmount();
  });
});
